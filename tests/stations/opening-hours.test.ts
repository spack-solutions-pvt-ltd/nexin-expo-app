import {
  dayProgress,
  formatHour,
  openingInfo,
  openingStatus,
  parseOpeningTimes,
  todaySegments,
  upcomingExceptions,
  weekSchedule,
  zoneOffset,
} from '@/features/stations/utils/openingHours';
import { brand } from '@/core/config';

const TZ = brand.timeZone;
const MINUTE = 60_000;
// 2026-12-14 is a Monday; 2026-12-20 a Sunday.
const OFFSET = zoneOffset(Date.UTC(2026, 11, 14), TZ);
const local = (day: number, hour: number, minute = 0) =>
  Date.UTC(2026, 11, day, hour, minute) - OFFSET * MINUTE;
const utcIso = (ms: number) => new Date(ms).toISOString();

const weekdays = (begin: string, end: string, days = [1, 2, 3, 4, 5, 6]) =>
  days.map(weekday => ({ weekday, period_begin: begin, period_end: end }));

const hours = (dto: object) => parseOpeningTimes(JSON.stringify(dto), TZ)!;

const at = (dto: object, ms: number) => {
  const status = openingStatus(hours(dto), ms);
  return { state: status.state, info: openingInfo(status), weekday: status.weekday };
};

describe('parseOpeningTimes', () => {
  it('hides missing, empty or malformed hours', () => {
    expect(parseOpeningTimes(null, TZ)).toBeNull();
    expect(parseOpeningTimes(undefined, TZ)).toBeNull();
    expect(parseOpeningTimes('', TZ)).toBeNull();
    expect(parseOpeningTimes('{not json', TZ)).toBeNull();
    expect(parseOpeningTimes('[]', TZ)).toBeNull();
    expect(parseOpeningTimes('{}', TZ)).toBeNull();
    expect(
      parseOpeningTimes(JSON.stringify({ twentyfourseven: false, regular_hours: [] }), TZ),
    ).toBeNull();
  });

  it('reads the JSON string, a plain object, or a string encoded twice', () => {
    const dto = { twentyfourseven: false, regular_hours: weekdays('07:00', '21:00', [1]) };
    const expected = {
      twentyFourSeven: false,
      regular: [{ weekday: 1, begin: 420, end: 1260 }],
      openings: [],
      closings: [],
      timeZone: TZ,
    };
    expect(parseOpeningTimes(JSON.stringify(dto), TZ)).toEqual(expected);
    expect(parseOpeningTimes(dto, TZ)).toEqual(expected);
    expect(parseOpeningTimes(JSON.stringify(JSON.stringify(dto)), TZ)).toEqual(expected);
  });

  it('drops bad periods and keeps the good ones', () => {
    const parsed = hours({
      regular_hours: [
        { weekday: 0, period_begin: '07:00', period_end: '09:00' },
        { weekday: 8, period_begin: '07:00', period_end: '09:00' },
        { weekday: 2, period_begin: '25:00', period_end: '09:00' },
        { weekday: 2, period_begin: 'soon' },
        { weekday: '3', period_begin: '07:00:00', period_end: '09:30' },
      ],
      exceptional_closings: [{ period_begin: 'nope', period_end: '2026-12-14T10:00:00Z' }],
    });
    expect(parsed.regular).toEqual([{ weekday: 3, begin: 420, end: 570 }]);
    expect(parsed.closings).toEqual([]);
  });
});

describe('openingStatus', () => {
  const week = { regular_hours: weekdays('07:00', '21:00') };

  it('maps Monday to 1 and Sunday to 7', () => {
    expect(at(week, local(14, 10)).weekday).toBe(1);
    expect(at(week, local(20, 10)).weekday).toBe(7);
  });

  it('24/7 stations are open all day', () => {
    expect(at({ twentyfourseven: true }, local(14, 3))).toMatchObject({
      state: 'open24',
      info: null,
    });
  });

  it('is open inside the hours and says when it closes', () => {
    expect(at(week, local(14, 10))).toMatchObject({ state: 'open', info: 'Closes at 9:00 PM' });
  });

  it('is closed outside the hours and says when it opens', () => {
    expect(at(week, local(14, 6, 30))).toMatchObject({
      state: 'closed',
      info: 'Opens at 7:00 AM',
    });
    expect(at(week, local(14, 22))).toMatchObject({
      state: 'closed',
      info: 'Opens tomorrow at 7:00 AM',
    });
  });

  it('opens on the exact start minute and closes on the exact end minute', () => {
    expect(at(week, local(14, 7)).state).toBe('open');
    expect(at(week, local(14, 6, 59)).state).toBe('closed');
    expect(at(week, local(14, 20, 59)).state).toBe('open');
    expect(at(week, local(14, 21)).state).toBe('closed');
  });

  it('handles several periods on one day', () => {
    const split = {
      regular_hours: [...weekdays('08:00', '12:00', [1]), ...weekdays('14:00', '20:00', [1])],
    };
    expect(at(split, local(14, 9))).toMatchObject({ state: 'open', info: 'Closes at 12:00 PM' });
    expect(at(split, local(14, 12))).toMatchObject({ state: 'closed', info: 'Opens at 2:00 PM' });
    expect(at(split, local(14, 15))).toMatchObject({ state: 'open', info: 'Closes at 8:00 PM' });
  });

  it('runs an overnight period into the next day', () => {
    // Friday 22:00 to Saturday 02:00.
    const night = { regular_hours: weekdays('22:00', '02:00', [5]) };
    expect(at(night, local(18, 23))).toMatchObject({
      state: 'open',
      info: 'Closes tomorrow at 2:00 AM',
    });
    expect(at(night, local(19, 1))).toMatchObject({ state: 'open', info: 'Closes at 2:00 AM' });
    expect(at(night, local(19, 2)).state).toBe('closed');
  });

  it('moves from one weekday to the next and names a closed day', () => {
    expect(at(week, local(20, 10))).toMatchObject({
      state: 'closed',
      info: 'Closed on Sunday · Opens tomorrow at 7:00 AM',
    });
    expect(at(week, local(19, 22))).toMatchObject({
      state: 'closed',
      info: 'Opens Monday at 7:00 AM',
    });
  });

  it('a special opening opens a closed day', () => {
    const sunday = {
      ...week,
      exceptional_openings: [
        { period_begin: utcIso(local(20, 10)), period_end: utcIso(local(20, 12)) },
      ],
    };
    expect(at(sunday, local(20, 11))).toMatchObject({ state: 'open', info: 'Closes at 12:00 PM' });
    expect(at(sunday, local(20, 12)).state).toBe('closed');
  });

  it('a special closing beats the regular hours', () => {
    const shut = {
      ...week,
      exceptional_closings: [
        { period_begin: utcIso(local(14, 10)), period_end: utcIso(local(14, 12)) },
      ],
    };
    expect(at(shut, local(14, 9, 59)).state).toBe('open');
    expect(at(shut, local(14, 11))).toMatchObject({ state: 'closed', info: 'Opens at 12:00 PM' });
    expect(at(shut, local(14, 12)).state).toBe('open');
  });

  it('a special closing beats 24/7 too', () => {
    const shut = {
      twentyfourseven: true,
      exceptional_closings: [
        { period_begin: utcIso(local(14, 10)), period_end: utcIso(local(14, 12)) },
      ],
    };
    expect(at(shut, local(14, 9))).toMatchObject({ state: 'open24', info: 'Closes at 10:00 AM' });
    expect(at(shut, local(14, 11))).toMatchObject({ state: 'closed', info: 'Opens at 12:00 PM' });
    expect(at(shut, local(14, 13))).toMatchObject({ state: 'open24', info: null });
  });
});

describe('UTC times read in India', () => {
  const india = 'Asia/Kolkata';
  const ist = (hour: number, minute = 0) =>
    Date.UTC(2026, 11, 14, hour, minute) - (5 * 60 + 30) * MINUTE;

  it('is 5:30 ahead of UTC', () => {
    expect(zoneOffset(Date.UTC(2026, 11, 14), india)).toBe(330);
  });

  it('places a UTC closing at the right Indian time, with or without the Z', () => {
    for (const suffix of ['Z', '']) {
      const parsed = parseOpeningTimes(
        {
          regular_hours: weekdays('07:00', '21:00'),
          // 04:30 to 06:30 UTC is 10:00 to 12:00 in India.
          exceptional_closings: [
            {
              period_begin: `2026-12-14T04:30:00${suffix}`,
              period_end: `2026-12-14T06:30:00${suffix}`,
            },
          ],
        },
        india,
      )!;
      expect(openingStatus(parsed, ist(9, 59)).state).toBe('open');
      const closed = openingStatus(parsed, ist(10));
      expect(closed.state).toBe('closed');
      expect(openingInfo(closed)).toBe('Opens at 12:00 PM');
    }
  });
});

describe('weekSchedule and special hours', () => {
  it('joins slots that touch, keeps slots with a gap apart', () => {
    const days = weekSchedule(
      hours({
        regular_hours: [
          { weekday: 6, period_begin: '02:00', period_end: '21:00' },
          { weekday: 6, period_begin: '21:00', period_end: '22:00' },
          { weekday: 6, period_begin: '22:00', period_end: '23:56' },
          { weekday: 1, period_begin: '14:00', period_end: '20:00' },
          { weekday: 1, period_begin: '08:00', period_end: '12:00' },
        ],
      }),
    );
    expect(days[5]!.periods).toEqual(['2:00 AM – 11:56 PM']);
    expect(days[0]!.periods).toEqual(['8:00 AM – 12:00 PM', '2:00 PM – 8:00 PM']);
  });

  it('lists Monday to Sunday, every period, and Closed days', () => {
    const days = weekSchedule(
      hours({
        regular_hours: [
          { weekday: 1, period_begin: '14:00', period_end: '20:00' },
          { weekday: 1, period_begin: '08:00', period_end: '12:00' },
          { weekday: 2, period_begin: '00:00', period_end: '24:00' },
          { weekday: 5, period_begin: '22:00', period_end: '02:00' },
        ],
      }),
    );
    expect(days.map(day => day.name)).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
    expect(days[0]!.periods).toEqual(['8:00 AM – 12:00 PM', '2:00 PM – 8:00 PM']);
    expect(days[1]!.periods).toEqual(['Open 24 hours']);
    expect(days[2]!.periods).toEqual([]);
    expect(days[4]!.periods).toEqual(['10:00 PM – 2:00 AM']);
  });

  it('shows every day as open 24 hours for a 24/7 station', () => {
    expect(
      weekSchedule(hours({ twentyfourseven: true })).every(
        day => day.periods[0] === 'Open 24 hours',
      ),
    ).toBe(true);
  });

  it('lists special hours that have not ended, soonest first', () => {
    const parsed = hours({
      twentyfourseven: true,
      exceptional_closings: [
        { period_begin: utcIso(local(25, 9)), period_end: utcIso(local(25, 18)) },
        { period_begin: utcIso(local(1, 9)), period_end: utcIso(local(1, 18)) },
      ],
      exceptional_openings: [
        { period_begin: utcIso(local(20, 10)), period_end: utcIso(local(21, 2)) },
      ],
    });
    expect(upcomingExceptions(parsed, local(14, 10))).toEqual([
      { open: true, label: 'Sun 20 Dec, 10:00 AM – Mon 21 Dec, 2:00 AM' },
      { open: false, label: 'Fri 25 Dec, 9:00 AM – 6:00 PM' },
    ]);
  });
});

describe('today timeline', () => {
  it('marks each open stretch of today, with special closings cut out', () => {
    const parsed = hours({
      regular_hours: [
        { weekday: 1, period_begin: '06:00', period_end: '12:00' },
        { weekday: 1, period_begin: '12:00', period_end: '18:00' },
      ],
      exceptional_closings: [
        { period_begin: utcIso(local(14, 9)), period_end: utcIso(local(14, 10)) },
      ],
    });
    expect(todaySegments(parsed, local(14, 8))).toEqual([
      { from: 6 / 24, to: 9 / 24 },
      { from: 10 / 24, to: 18 / 24 },
    ]);
  });

  it('includes the tail of last night and fills a 24/7 day', () => {
    const night = hours({ regular_hours: weekdays('22:00', '02:00', [7]) });
    expect(todaySegments(night, local(14, 8))).toEqual([{ from: 0, to: 2 / 24 }]);
    expect(todaySegments(hours({ twentyfourseven: true }), local(14, 8))).toEqual([
      { from: 0, to: 1 },
    ]);
  });

  it('places now on the day and labels the hours', () => {
    const parsed = hours({ twentyfourseven: true });
    expect(dayProgress(openingStatus(parsed, local(14, 12)), local(14, 12))).toBeCloseTo(0.5);
    expect([0, 6, 12, 18, 24].map(formatHour)).toEqual(['12 AM', '6 AM', '12 PM', '6 PM', '12 AM']);
  });
});
