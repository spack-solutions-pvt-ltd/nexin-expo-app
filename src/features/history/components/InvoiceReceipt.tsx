import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import InvoiceHero from './InvoiceHero';
import ReceiptBarcode from './ReceiptBarcode';
import ReceiptDivider from './ReceiptDivider';
import ReceiptRow from './ReceiptRow';
import ReceiptSurface from './ReceiptSurface';

import { layout, space, useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { riseIn } from '@/shared/utils/motion';

import { INVOICE_COPY, STATUS_COPY } from '../constants/history.constants';
import type { Invoice, ReceiptDensity } from '../types/history.types';
import { invoiceLines } from '../utils/receipt';

type InvoiceReceiptProps = {
  invoice: Invoice;
  step?: number;
  // Stretches to the height it is given, spreading the spare room between sections.
  fill?: boolean;
  density?: ReceiptDensity;
};

// The invoice as a receipt: who and how much, then line items in groups split by tear lines.
const InvoiceReceipt = ({
  invoice,
  step = 1,
  fill = false,
  density = 'full',
}: InvoiceReceiptProps) => {
  const t = useTheme();
  const lines = invoiceLines(invoice, brand.locale);
  const status = invoice.status ?? 'completed';
  const tones = {
    completed: { chip: 'success', glow: t.colors.success },
    active: { chip: 'accent', glow: t.colors.accent },
    failed: { chip: 'danger', glow: t.colors.danger },
  } as const;
  const tone = tones[status];
  const full = density === 'full';
  const dense = density === 'dense';

  const sections = [
    { title: INVOICE_COPY.session, lines: lines.session },
    { title: INVOICE_COPY.location, lines: lines.location },
    { title: INVOICE_COPY.billing, lines: lines.billing },
  ].filter(section => section.lines.length);

  return (
    <Animated.View entering={riseIn(step)} style={fill ? styles.fill : null}>
      <ReceiptSurface glow={tone.glow} fill={fill}>
        <InvoiceHero
          stationName={invoice.stationName}
          total={lines.total}
          status={STATUS_COPY[status]}
          tone={tone.chip}
        />

        {sections.map(section => (
          <Fragment key={section.title}>
            <ReceiptDivider stretch={fill} />
            {section.lines.map(line => (
              <ReceiptRow
                key={line.label}
                label={line.label}
                value={line.value}
                wrap={line.wrap}
                dense={dense}
                large={!dense}
              />
            ))}
          </Fragment>
        ))}

        {lines.total ? (
          <View style={[styles.total, { borderTopColor: t.colors.border }]}>
            <ReceiptRow label={INVOICE_COPY.total} value={lines.total} strong />
          </View>
        ) : null}

        {invoice.transactionId && full ? (
          <>
            <ReceiptDivider stretch={fill} />
            <ReceiptBarcode label={INVOICE_COPY.sessionId} code={invoice.transactionId} />
          </>
        ) : null}
      </ReceiptSurface>
    </Animated.View>
  );
};

export default InvoiceReceipt;

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  total: { marginTop: space[3], paddingTop: space[3], borderTopWidth: layout.hairline },
});
