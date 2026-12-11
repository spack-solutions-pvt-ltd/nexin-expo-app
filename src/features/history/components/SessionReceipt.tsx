import { StyleSheet, View } from 'react-native';

import Animated from 'react-native-reanimated';

import { AppText } from '@/shared/components';

import ReceiptBarcode from './ReceiptBarcode';
import ReceiptDivider from './ReceiptDivider';
import ReceiptHeader from './ReceiptHeader';
import ReceiptRow from './ReceiptRow';
import ReceiptSurface from './ReceiptSurface';
import ReceiptTotal from './ReceiptTotal';

import { space, useTheme } from '@/shared/theme';

import { brand } from '@/core/config';
import { riseIn } from '@/shared/utils/motion';

import { RECEIPT_COPY } from '../constants/history.constants';
import type { SessionReceiptData } from '../types/history.types';
import {
  receiptBillingLines,
  receiptEnergyLines,
  receiptSessionLines,
  receiptTotal,
} from '../utils/receipt';

type SessionReceiptProps = {
  receipt: SessionReceiptData;
  // Where the rise-in stagger starts.
  step?: number;
  // Stretches to the height it is given, spreading the spare room between sections.
  fill?: boolean;
  // Without the barcode and thank-you note, for short screens.
  compact?: boolean;
};

const SessionReceipt = ({
  receipt,
  step = 1,
  fill = false,
  compact = false,
}: SessionReceiptProps) => {
  const t = useTheme();
  const completed = receipt.outcome === 'completed';
  const total = receiptTotal(receipt) ?? '—';
  const session = receiptSessionLines(receipt, brand.locale);
  const energy = receiptEnergyLines(receipt);
  const billing = receiptBillingLines(receipt);

  return (
    <Animated.View entering={riseIn(step)} style={fill ? styles.fill : null}>
      <ReceiptSurface fill={fill} glow={completed ? t.colors.success : t.colors.warning}>
        <ReceiptHeader
          title={receipt.stationName}
          status={completed ? RECEIPT_COPY.completed : RECEIPT_COPY.stopped}
          tone={completed ? 'success' : 'warning'}
        />

        {session.length ? <ReceiptDivider stretch={fill} /> : null}
        {session.map(line => (
          <ReceiptRow key={line.label} label={line.label} value={line.value} />
        ))}

        {energy.length ? <ReceiptDivider stretch={fill} /> : null}
        {energy.map(line => (
          <ReceiptRow key={line.label} label={line.label} value={line.value} />
        ))}

        {billing.length ? <ReceiptDivider stretch={fill} /> : null}
        {billing.map(line => (
          <ReceiptRow key={line.label} label={line.label} value={line.value} />
        ))}

        <ReceiptTotal label={RECEIPT_COPY.totalPaid} value={total} />

        {compact ? null : (
          <>
            <ReceiptDivider stretch={fill} />
            <View style={styles.footer}>
              {receipt.sessionId ? (
                <ReceiptBarcode label={RECEIPT_COPY.sessionId} code={receipt.sessionId} />
              ) : null}
              <AppText variant="caption" tone="secondary" align="center">
                {completed ? RECEIPT_COPY.thanks : RECEIPT_COPY.thanksStopped}
              </AppText>
            </View>
          </>
        )}
      </ReceiptSurface>
    </Animated.View>
  );
};

export default SessionReceipt;

const styles = StyleSheet.create({
  fill: { flexGrow: 1 },
  footer: { alignItems: 'center', gap: space[2] },
});
