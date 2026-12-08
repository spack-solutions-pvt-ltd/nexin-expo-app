import { StyleSheet } from 'react-native';

import { Download, Info } from 'lucide-react-native';

import { AppButton, AppNotice, AppPageHeader, AppScreen } from '@/shared/components';

import InvoicePending from '../components/InvoicePending';
import InvoiceSection, { type InvoiceLine } from '../components/InvoiceSection';
import ReceiptCard from '../components/ReceiptCard';

import { space } from '@/shared/theme';

import { brand } from '@/core/config';
import { formatPaise, formatRate, taxLines, type TaxLine } from '@/shared/utils/money';

import { HISTORY_COPY, HISTORY_HREF, INVOICE_COPY } from '../constants/history.constants';
import { useInvoice } from '../hooks/useInvoice';
import { formatDateTime, formatDuration, formatKwh } from '../utils/history';

type InvoiceScreenProps = {
  id: string;
};

const money = (paise: number | null) => (paise === null ? null : formatPaise(paise));

// Invoice (BLUEPRINT C5): a receipt card with the station and the total, then session,
// location and billing, and Download Invoice (the PDF, into Files / Downloads via the share
// sheet). An active session shows a note instead of the download.
const InvoiceScreen = ({ id }: InvoiceScreenProps) => {
  const screen = useInvoice(id);
  const invoice = screen.invoice;

  const header = (
    <AppPageHeader
      title={INVOICE_COPY.title}
      subtitle={INVOICE_COPY.subtitle}
      fallbackHref={HISTORY_HREF.list}
    />
  );

  if (!invoice) {
    return (
      <AppScreen scroll wash contentStyle={styles.content}>
        {header}
        <InvoicePending
          failed={screen.failed}
          errorMessage={screen.errorMessage}
          onRetry={screen.retry}
        />
      </AppScreen>
    );
  }

  const done = invoice.status === 'completed' || invoice.status === null;
  const taxes =
    invoice.taxPaise !== null ? taxLines(invoice.taxPaise, invoice.taxPercent, brand.taxModel) : [];
  const taxLabel = (line: TaxLine) => {
    if (line.rate === null) return INVOICE_COPY.tax;
    if (line.kind === 'cgst') return INVOICE_COPY.cgst(line.rate);
    if (line.kind === 'sgst') return INVOICE_COPY.sgst(line.rate);
    return INVOICE_COPY.gst(line.rate);
  };
  const connector = [
    invoice.connectorType,
    invoice.connectorId ? HISTORY_COPY.connector(invoice.connectorId) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const session: InvoiceLine[] = [
    { label: INVOICE_COPY.dateTime, value: formatDateTime(invoice.startedAt, brand.locale) },
    { label: INVOICE_COPY.energy, value: formatKwh(invoice.energyKwh), divider: true },
    { label: INVOICE_COPY.duration, value: formatDuration(invoice.durationMin), divider: true },
    {
      label: INVOICE_COPY.battery,
      value:
        invoice.startSoc !== null && invoice.stopSoc !== null
          ? INVOICE_COPY.soc(invoice.startSoc, invoice.stopSoc)
          : null,
      divider: true,
    },
    { label: INVOICE_COPY.chargerType, value: invoice.chargerType, divider: true },
    { label: INVOICE_COPY.connector, value: connector || null, divider: true },
    { label: INVOICE_COPY.chargerId, value: invoice.chargerId, divider: true },
  ];
  const location: InvoiceLine[] = [
    { label: INVOICE_COPY.address, value: invoice.address || null },
    { label: INVOICE_COPY.vehicle, value: invoice.vehicleRegNo, divider: true },
    { label: INVOICE_COPY.helpLine, value: invoice.helpNumber, divider: true },
  ];
  const billing: InvoiceLine[] = [
    { label: INVOICE_COPY.energyCharge, value: money(invoice.energyPaise) },
    {
      label: INVOICE_COPY.rate,
      value:
        invoice.ratePaise !== null ? INVOICE_COPY.ratePerKwh(formatRate(invoice.ratePaise)) : null,
      divider: true,
    },
    ...taxes.map(line => ({ label: taxLabel(line), value: money(line.paise), divider: true })),
    { label: INVOICE_COPY.total, value: money(invoice.totalPaise), strong: true, divider: true },
  ];

  return (
    <AppScreen
      scroll
      wash
      contentStyle={styles.content}
      footer={
        done ? (
          <AppButton
            label={screen.downloading ? INVOICE_COPY.downloading : INVOICE_COPY.download}
            icon={Download}
            onPress={screen.download}
            loading={screen.downloading}
          />
        ) : undefined
      }
    >
      {header}

      <ReceiptCard
        id={invoice.id}
        status={invoice.status}
        stationName={invoice.stationName}
        dateTime={formatDateTime(invoice.startedAt, brand.locale)}
        total={money(invoice.totalPaise)}
        transactionId={invoice.transactionId}
      />

      {!done ? <AppNotice tone="info" icon={Info} body={INVOICE_COPY.activeNote} /> : null}

      <InvoiceSection title={INVOICE_COPY.session} lines={session} step={2} />
      <InvoiceSection title={INVOICE_COPY.location} lines={location} step={3} />
      <InvoiceSection title={INVOICE_COPY.billing} lines={billing} step={4} />
    </AppScreen>
  );
};

export default InvoiceScreen;

const styles = StyleSheet.create({
  content: { gap: space[4], paddingTop: space[2] },
});
