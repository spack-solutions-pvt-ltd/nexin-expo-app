import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { apiError } from '@/core/api';
import { sessionStore } from '@/core/session';
import { authApi } from '@/features/auth/api/auth.api';
import { SessionSummaryScreen } from '@/features/charging';
import { chargingApi } from '@/features/charging/api/charging.api';
import { toActiveSession } from '@/features/charging/mappers/charging.mapper';
import { readSessionLimit, saveSessionLimit } from '@/features/charging/utils/sessionLimit';
import { historyApi } from '@/features/history/api/history.api';
import { kv, KV_KEYS } from '@/core/storage';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
    dismissTo: jest.fn(),
    canGoBack: jest.fn(() => true),
  },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/auth/api/auth.api', () => ({
  ...jest.requireActual('@/features/auth/api/auth.api'),
  authApi: { ...jest.requireActual('@/features/auth/api/auth.api').authApi, getUser: jest.fn() },
}));
jest.mock('@/features/charging/api/charging.api', () => ({
  ...jest.requireActual('@/features/charging/api/charging.api'),
  chargingApi: { getSession: jest.fn(), getLiveSessions: jest.fn(async () => []) },
}));
jest.mock('@/features/history/api/history.api', () => ({
  ...jest.requireActual('@/features/history/api/history.api'),
  historyApi: { downloadInvoicePdf: jest.fn() },
}));

const getSession = jest.mocked(chargingApi.getSession);
const downloadPdf = jest.mocked(historyApi.downloadInvoicePdf);

const session = (
  over: { status?: number; powerType?: string; price?: string; portType?: string | null } = {},
) =>
  toActiveSession(
    {
      transaction: {
        id: 501,
        transactionId: 9001,
        chargerId: 'Kalpa_60KW_01',
        status: over.status ?? 1,
        startDate: '2026-11-30T08:00:00.000Z',
        updatedAt: '2026-11-30T08:42:10.000Z',
        totalWh: 12400,
        calcPrice: 18.99,
        calcTaxPercent: 18,
        price: over.price ?? '277.86',
        startSoc: 35,
        stopSoc: 80,
        charger: {
          powerType: over.powerType ?? 'DC',
          chargerId: 'Kalpa_60KW_01',
          station: {
            name: 'Demo Charging Station',
            helpNumber: '+919000000000',
          },
        },
      },
      connectorDetails: over.portType === null ? [] : [{ portType: over.portType ?? 'CCS2' }],
    },
    'S-77',
  );

const open = () => renderWithApp(<SessionSummaryScreen sessionId="S-77" />);

beforeEach(async () => {
  jest.clearAllMocks();
  kv.remove(KV_KEYS.sessionLimits);
  getSession.mockResolvedValue(session());
  jest.mocked(authApi.getUser).mockRejectedValue(new Error('not needed'));
  await sessionStore.getState().signIn('consumer', { accessToken: 'a', refreshToken: 'r' });
});

describe('Charging Session Summary', () => {
  it('shows the session as a receipt', async () => {
    await open();

    expect(await screen.findByText('Charging session completed')).toBeTruthy();
    expect(screen.getByText('Demo Charging Station')).toBeTruthy();
    expect(screen.getByText('EV charging receipt')).toBeTruthy();

    expect(screen.getByLabelText('Session ID, 9001')).toBeTruthy();
    expect(screen.getByLabelText('Charger, Kalpa_60KW_01 · DC')).toBeTruthy();
    expect(screen.getByLabelText('Connector, CCS2')).toBeTruthy();
    expect(screen.getByLabelText(/^Start, 30 Nov 2026/)).toBeTruthy();
    expect(screen.getByLabelText(/^End, 30 Nov 2026/)).toBeTruthy();
    expect(screen.getByLabelText('Duration, 42 min')).toBeTruthy();
    expect(screen.getByLabelText('Energy Delivered, 12.40 kWh')).toBeTruthy();
    expect(screen.getByLabelText('Battery, 35% → 80%')).toBeTruthy();
    expect(screen.queryByText('+919000000000')).toBeNull();
  });

  it('bills the rate, the cost before GST, one combined GST line and the total, which add up', async () => {
    await open();
    await screen.findByText('Charging session completed');

    expect(screen.getByLabelText('Rate, ₹18.99/kWh')).toBeTruthy();
    expect(screen.getByLabelText('Charging cost, ₹235.47')).toBeTruthy();
    expect(screen.getByLabelText('GST (18%), ₹42.39')).toBeTruthy();
    expect(screen.queryByLabelText(/^[CS]GST/)).toBeNull();
    expect(screen.getByLabelText('Total amount paid, ₹277.86')).toBeTruthy();
  });

  it('leaves out what the API did not send', async () => {
    getSession.mockResolvedValue(session({ powerType: 'AC', portType: null }));
    await open();
    await screen.findByText('Charging session completed');

    expect(screen.queryByLabelText(/^Connector, /)).toBeNull();
    expect(screen.queryByLabelText(/^Battery, /)).toBeNull();
    expect(screen.getByLabelText('Charger, Kalpa_60KW_01 · AC')).toBeTruthy();
  });

  it('a session that ended without completing says it stopped', async () => {
    getSession.mockResolvedValue(session({ status: 3 }));
    await open();

    expect(await screen.findByText('Charging session stopped')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Download Receipt' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Back' })).toBeTruthy();
  });

  it('forgets the saved limit once the session has ended', async () => {
    saveSessionLimit('S-77', { mode: 'amount', limit: 20000, connectorId: '1' });
    await open();

    await screen.findByText('Charging session completed');
    expect(readSessionLimit('S-77')).toBeNull();
  });

  it('a failed load offers Retry instead of showing ₹0.00', async () => {
    getSession.mockRejectedValueOnce(apiError('Network Error', 'network'));
    await open();

    expect(await screen.findByText("Couldn't load this session")).toBeTruthy();
    expect(screen.queryByText('₹0.00')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Charging session completed')).toBeTruthy();
  });

  it('a session still running points to the live screen', async () => {
    getSession.mockResolvedValue(session({ status: 2 }));
    await open();

    expect(await screen.findByText('Still charging')).toBeTruthy();
    expect(screen.queryByText('Download Receipt')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'View live session' }));
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/(app)/charging/[sessionId]',
      params: { sessionId: 'S-77' },
    });
  });

  it('has no Go Back button; back goes home, never to the screen that started the charge', async () => {
    await open();
    await screen.findByText('Charging session completed');

    expect(screen.queryByRole('button', { name: 'Go Back' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(router.dismissTo).toHaveBeenCalledWith('/(app)/(tabs)/home');
    expect(router.back).not.toHaveBeenCalled();
  });

  it('downloads the receipt by the transaction database id', async () => {
    downloadPdf.mockResolvedValue('file:///cache/invoice-9001.pdf');
    await open();

    await fireEvent.press(await screen.findByRole('button', { name: 'Download Receipt' }));
    await waitFor(() => expect(downloadPdf).toHaveBeenCalledWith('501', 'invoice-9001.pdf'));
  });
});
