import { toActiveSession } from '@/features/charging/mappers/charging.mapper';
import { receiptBilling, toSessionReceipt } from '@/features/charging/utils/receipt';

const DTO = {
  transaction: {
    id: 501,
    transactionId: 9001,
    chargerId: 'Kalpa_60KW_01',
    status: 1,
    startDate: '2026-11-30T08:00:00.000Z',
    updatedAt: '2026-11-30T08:42:00.000Z',
    totalWh: 12400,
    calcPrice: 18.99,
    calcTaxPercent: 18,
    price: '277.86',
    startSoc: 35,
    stopSoc: 80,
    charger: { powerType: 'DC', chargerId: 'Kalpa_60KW_01', station: { name: 'Demo Station' } },
  },
  connectorDetails: [{ portType: 'CCS2' }],
};

describe('receiptBilling', () => {
  it('works the cost back from a GST-inclusive total, so the lines add up', () => {
    const bill = receiptBilling(27786, 18);
    expect(bill).toEqual({ energyPaise: 23547, taxPaise: 4239, taxPercent: 18 });
    expect(bill.energyPaise + (bill.taxPaise ?? 0)).toBe(27786);
  });

  it('no GST leaves the whole total as the charging cost', () => {
    expect(receiptBilling(10000, 0)).toEqual({
      energyPaise: 10000,
      taxPaise: null,
      taxPercent: null,
    });
  });
});

describe('toSessionReceipt', () => {
  it('maps a finished session', () => {
    expect(toSessionReceipt(toActiveSession(DTO, 'S-77'))).toEqual({
      outcome: 'completed',
      stationName: 'Demo Station',
      sessionId: '9001',
      chargerId: 'Kalpa_60KW_01',
      powerType: 'DC',
      connectorType: 'CCS2',
      connectorId: null,
      startedAt: '2026-11-30T08:00:00.000Z',
      endedAt: '2026-11-30T08:42:00.000Z',
      durationMin: 42,
      energyKwh: 12.4,
      battery: { start: 35, end: 80 },
      ratePaise: 1899,
      energyPaise: 23547,
      taxPaise: 4239,
      taxPercent: 18,
      totalPaise: 27786,
      paymentStatus: null,
    });
  });

  it('missing values come out as null, never as made-up ones', () => {
    const receipt = toSessionReceipt(
      toActiveSession({ transaction: { status: 3, charger: { powerType: 'AC' } } }, 'S-1'),
    );
    expect(receipt).toMatchObject({
      outcome: 'stopped',
      stationName: null,
      sessionId: 'S-1',
      chargerId: null,
      connectorType: null,
      startedAt: null,
      endedAt: null,
      durationMin: null,
      battery: null,
      ratePaise: null,
      taxPaise: null,
    });
  });

  it('prefers the settled price, else the computed spend', () => {
    const session = toActiveSession(
      { ...DTO, transaction: { ...DTO.transaction, price: null } },
      'S',
    );
    expect(toSessionReceipt(session).totalPaise).toBe(session.spentPaise);
  });
});
