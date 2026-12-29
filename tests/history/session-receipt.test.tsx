import { screen } from '@testing-library/react-native';

import { SessionReceipt, type SessionReceiptData } from '@/features/history';
import type { Invoice } from '@/features/history/types/history.types';
import { invoiceDensity, receiptOutline } from '@/features/history/utils/receipt';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');

const RECEIPT: SessionReceiptData = {
  outcome: 'completed',
  stationName: 'Demo Station',
  sessionId: '9001',
  chargerId: 'Kalpa_60KW_01',
  powerType: 'AC',
  connectorType: 'Type 2',
  connectorId: '1',
  startedAt: '2026-11-30T08:00:00.000Z',
  endedAt: '2026-11-30T08:42:00.000Z',
  durationMin: 42,
  energyKwh: 12.4,
  battery: null,
  ratePaise: 1899,
  energyPaise: 23547,
  taxPaise: 4239,
  taxPercent: 18,
  totalPaise: 27786,
  paymentStatus: 'Paid',
};

describe('SessionReceipt', () => {
  it('shows every line, the total and the barcode footer', async () => {
    await renderWithApp(<SessionReceipt receipt={RECEIPT} />);

    expect(screen.getByText('Demo Station')).toBeTruthy();
    expect(screen.getByLabelText('Connector, Type 2 · C1')).toBeTruthy();
    expect(screen.getByLabelText('Rate, ₹18.99/kWh')).toBeTruthy();
    expect(screen.getByLabelText('Total amount paid, ₹277.86')).toBeTruthy();
    expect(screen.getByLabelText('Session ID, 9001')).toBeTruthy();
    expect(screen.getByText('Session ID · 9001', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(/Thank you for charging with us!/)).toBeTruthy();
  });

  it('compact keeps every line but drops the barcode and the thank-you note', async () => {
    await renderWithApp(<SessionReceipt receipt={RECEIPT} compact />);

    expect(screen.getByLabelText('Session ID, 9001')).toBeTruthy();
    expect(screen.getByLabelText('Charging cost, ₹235.47')).toBeTruthy();
    expect(screen.queryByText('Session ID · 9001', { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByText(/Thank you for charging with us!/)).toBeNull();
  });
});

describe('receiptOutline', () => {
  const shape = { corner: 8, bite: 6, gap: 6, inset: 0 };

  it('closes a path with rounded corners and bites on all four edges', () => {
    const d = receiptOutline(200, 400, shape);
    expect(d.startsWith('M 0 8')).toBe(true);
    expect(d.endsWith('Z')).toBe(true);

    const across = Math.floor((200 - 16 - 6) / 18);
    const down = Math.floor((400 - 16 - 6) / 18);
    expect(d.match(/A 6 6 0 0 0/g)).toHaveLength(across * 2 + down * 2);
  });

  it('a card too narrow for bites keeps just the corners', () => {
    const d = receiptOutline(20, 20, shape);
    expect(d).not.toContain('A 6 6');
    expect(d.match(/A 8 8 0 0 1/g)).toHaveLength(4);
  });
});

describe('invoiceDensity', () => {
  const invoice: Invoice = {
    id: '41',
    transactionId: '9001',
    status: 'completed',
    startedAt: '2026-11-12T10:00:00.000Z',
    stoppedAt: '2026-11-12T11:20:00.000Z',
    durationMin: 80,
    energyKwh: 10,
    startSoc: 20,
    stopSoc: 80,
    chargerType: 'DC',
    connectorType: 'CCS2',
    chargerId: 'CRZ_01',
    connectorId: '2',
    stationName: 'Hub One',
    address: 'MG Road, Hyderabad',
    helpNumber: null,
    vehicleRegNo: 'KA01AB1234',
    energyPaise: 30000,
    ratePaise: 3000,
    taxPaise: 5400,
    taxPercent: 18,
    totalPaise: 35400,
  };

  it('shows everything on a tall screen', () => {
    expect(invoiceDensity(invoice, 840)).toBe('full');
  });

  it('drops the barcode before shrinking the text', () => {
    expect(invoiceDensity(invoice, 760)).toBe('plain');
  });

  it('uses small rows on a short screen', () => {
    expect(invoiceDensity(invoice, 600)).toBe('dense');
  });

  it('a short invoice keeps the full look on a smaller screen', () => {
    const short = { ...invoice, startSoc: null, chargerId: null, address: '', vehicleRegNo: null };
    expect(invoiceDensity(short, 760)).toBe('full');
  });
});
