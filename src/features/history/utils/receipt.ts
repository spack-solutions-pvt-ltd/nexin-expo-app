import { brand } from '@/core/config';
import { formatPaise, formatRate, taxLines, type TaxLine } from '@/shared/utils/money';

import { formatDateTime, formatDuration, formatKwh } from './history';
import { HISTORY_COPY, INVOICE_COPY, RECEIPT_COPY } from '../constants/history.constants';
import type { Invoice, ReceiptDensity, SessionReceiptData } from '../types/history.types';

type ReceiptText = { label: string; value: string | null };

const money = (paise: number | null) => (paise === null ? null : formatPaise(paise));
const joined = (...parts: (string | null)[]) => parts.filter(Boolean).join(' · ') || null;
const shown = (lines: ReceiptText[]) =>
  lines.filter((line): line is { label: string; value: string } => !!line.value);

const taxLabel = (line: TaxLine) => {
  if (line.rate === null) return INVOICE_COPY.tax;
  if (line.kind === 'cgst') return INVOICE_COPY.cgst(line.rate);
  if (line.kind === 'sgst') return INVOICE_COPY.sgst(line.rate);
  return INVOICE_COPY.gst(line.rate);
};

export function receiptSessionLines(receipt: SessionReceiptData, locale: string) {
  return shown([
    { label: RECEIPT_COPY.sessionId, value: receipt.sessionId },
    { label: RECEIPT_COPY.charger, value: joined(receipt.chargerId, receipt.powerType) },
    {
      label: RECEIPT_COPY.connector,
      value: joined(
        receipt.connectorType,
        receipt.connectorId ? HISTORY_COPY.connector(receipt.connectorId) : null,
      ),
    },
    { label: RECEIPT_COPY.start, value: formatDateTime(receipt.startedAt, locale) },
    { label: RECEIPT_COPY.end, value: formatDateTime(receipt.endedAt, locale) },
    { label: RECEIPT_COPY.duration, value: formatDuration(receipt.durationMin) },
  ]);
}

export function receiptEnergyLines(receipt: SessionReceiptData) {
  const { battery } = receipt;
  return shown([
    { label: RECEIPT_COPY.energy, value: formatKwh(receipt.energyKwh) },
    {
      label: RECEIPT_COPY.battery,
      value: battery ? INVOICE_COPY.soc(battery.start, battery.end) : null,
    },
  ]);
}

export function receiptBillingLines(receipt: SessionReceiptData) {
  const taxes =
    // One combined GST line on the receipt, whatever the brand's invoice split.
    receipt.taxPaise !== null ? taxLines(receipt.taxPaise, receipt.taxPercent, 'SINGLE') : [];

  return shown([
    {
      label: RECEIPT_COPY.rate,
      value: receipt.ratePaise ? RECEIPT_COPY.ratePerKwh(formatRate(receipt.ratePaise)) : null,
    },
    { label: RECEIPT_COPY.chargingCost, value: money(receipt.energyPaise) },
    ...taxes.map(line => ({ label: taxLabel(line), value: formatPaise(line.paise) })),
  ]);
}

export const receiptTotal = (receipt: SessionReceiptData) => money(receipt.totalPaise);

type OutlineShape = { corner: number; bite: number; gap: number; inset: number };

// Centres of the bites along one straight run, spread evenly and centred.
function biteCentres(from: number, run: number, bite: number, gap: number): number[] {
  const pitch = bite * 2 + gap;
  const count = Math.max(0, Math.floor((run - gap) / pitch));
  const start = from + (run - count * pitch + gap) / 2 + bite;
  return Array.from({ length: count }, (_, i) => start + i * pitch);
}

// A card outline with rounded corners and half-circle bites along every edge.
// Drawn clockwise; each bite arcs counter-clockwise, so it cuts into the card.
export function receiptOutline(width: number, height: number, shape: OutlineShape): string {
  const { corner: r, bite: b, gap, inset: o } = shape;
  const left = o;
  const right = width - o;
  const top = o;
  const bottom = height - o;
  const across = biteCentres(left + r, right - left - r * 2, b, gap);
  const down = biteCentres(top + r, bottom - top - r * 2, b, gap);
  const bite = `A ${b} ${b} 0 0 0`;

  return [
    `M ${left} ${top + r}`,
    `A ${r} ${r} 0 0 1 ${left + r} ${top}`,
    ...across.map(x => `L ${x - b} ${top} ${bite} ${x + b} ${top}`),
    `L ${right - r} ${top}`,
    `A ${r} ${r} 0 0 1 ${right} ${top + r}`,
    ...down.map(y => `L ${right} ${y - b} ${bite} ${right} ${y + b}`),
    `L ${right} ${bottom - r}`,
    `A ${r} ${r} 0 0 1 ${right - r} ${bottom}`,
    ...[...across].reverse().map(x => `L ${x + b} ${bottom} ${bite} ${x - b} ${bottom}`),
    `L ${left + r} ${bottom}`,
    `A ${r} ${r} 0 0 1 ${left} ${bottom - r}`,
    ...[...down].reverse().map(y => `L ${left} ${y + b} ${bite} ${left} ${y - b}`),
    'Z',
  ].join(' ');
}

type InvoiceText = ReceiptText & { wrap?: boolean };

const shownInvoice = (lines: InvoiceText[]) =>
  lines.filter((line): line is InvoiceText & { value: string } => !!line.value);

// The invoice's own lines, as the old screen showed them; the GST split follows the brand.
export function invoiceLines(invoice: Invoice, locale: string) {
  const taxes =
    invoice.taxPaise !== null ? taxLines(invoice.taxPaise, invoice.taxPercent, brand.taxModel) : [];

  return {
    session: shownInvoice([
      { label: INVOICE_COPY.sessionId, value: invoice.transactionId },
      { label: INVOICE_COPY.dateTime, value: formatDateTime(invoice.startedAt, locale) },
      { label: INVOICE_COPY.energy, value: formatKwh(invoice.energyKwh) },
      { label: INVOICE_COPY.duration, value: formatDuration(invoice.durationMin) },
      {
        label: INVOICE_COPY.battery,
        value:
          invoice.startSoc !== null && invoice.stopSoc !== null
            ? INVOICE_COPY.soc(invoice.startSoc, invoice.stopSoc)
            : null,
      },
      { label: INVOICE_COPY.chargerType, value: invoice.chargerType },
      {
        label: INVOICE_COPY.connector,
        value: joined(
          invoice.connectorType,
          invoice.connectorId ? HISTORY_COPY.connector(invoice.connectorId) : null,
        ),
      },
      { label: INVOICE_COPY.chargerId, value: invoice.chargerId },
    ]),
    location: shownInvoice([
      { label: INVOICE_COPY.address, value: invoice.address || null, wrap: true },
      { label: INVOICE_COPY.vehicle, value: invoice.vehicleRegNo },
      { label: INVOICE_COPY.helpLine, value: invoice.helpNumber },
    ]),
    billing: shownInvoice([
      { label: INVOICE_COPY.energyCharge, value: money(invoice.energyPaise) },
      {
        label: INVOICE_COPY.rate,
        value:
          invoice.ratePaise !== null
            ? INVOICE_COPY.ratePerKwh(formatRate(invoice.ratePaise))
            : null,
      },
      ...taxes.map(line => ({ label: taxLabel(line), value: formatPaise(line.paise) })),
    ]),
    total: money(invoice.totalPaise),
  };
}

// Rough heights (pt) of the invoice card's parts, to pick a density that fits without scrolling.
const INVOICE_HEIGHT = {
  base: 310,
  barcode: 80,
  row: 26,
  wrapExtra: 20,
};

export function invoiceDensity(invoice: Invoice, available: number): ReceiptDensity {
  const lines = invoiceLines(invoice, brand.locale);
  const rows = lines.session.length + lines.location.length + lines.billing.length;
  const wraps = lines.location.filter(line => line.wrap).length * INVOICE_HEIGHT.wrapExtra;
  const plain = INVOICE_HEIGHT.base + rows * INVOICE_HEIGHT.row + wraps;

  if (plain + INVOICE_HEIGHT.barcode <= available) return 'full';
  if (plain <= available) return 'plain';
  return 'dense';
}
