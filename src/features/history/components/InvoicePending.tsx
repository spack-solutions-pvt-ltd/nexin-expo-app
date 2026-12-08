import { StyleSheet, View } from 'react-native';

import { AppErrorState, AppSkeleton } from '@/shared/components';

import { radius, space } from '@/shared/theme';

import { INVOICE_COPY } from '../constants/history.constants';

type InvoicePendingProps = {
  failed: boolean;
  errorMessage: string;
  onRetry: () => void;
};

// Before the invoice is in: an error with Retry, or skeleton cards.
const InvoicePending = ({ failed, errorMessage, onRetry }: InvoicePendingProps) => {
  if (failed) {
    return (
      <AppErrorState
        title={INVOICE_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={INVOICE_COPY.retry}
      />
    );
  }

  return (
    <View testID="invoice-loading" style={styles.loading}>
      <AppSkeleton height={space[12] * 3} radius={radius.card} />
      <AppSkeleton height={space[12] * 4} radius={radius.card} />
      <AppSkeleton height={space[12] * 3} radius={radius.card} />
    </View>
  );
};

export default InvoicePending;

const styles = StyleSheet.create({
  loading: { gap: space[3] },
});
