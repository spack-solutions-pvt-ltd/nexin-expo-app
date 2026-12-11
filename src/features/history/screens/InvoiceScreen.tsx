import { StyleSheet, useWindowDimensions } from 'react-native';

import { Download, Info } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIconButton, AppNotice, AppScreen, AppTopBar } from '@/shared/components';

import InvoicePending from '../components/InvoicePending';
import InvoiceReceipt from '../components/InvoiceReceipt';

import { space } from '@/shared/theme';

import { HISTORY_HREF, INVOICE_COPY } from '../constants/history.constants';
import { useInvoice } from '../hooks/useInvoice';
import { invoiceDensity } from '../utils/receipt';

const TOP_BAR_HEIGHT = 64;
const NOTE_HEIGHT = 72;

type InvoiceScreenProps = {
  id: string;
};

const InvoiceScreen = ({ id }: InvoiceScreenProps) => {
  const screen = useInvoice(id);
  const invoice = screen.invoice;
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, space[4]);

  const done = !!invoice && (invoice.status === 'completed' || invoice.status === null);

  const header = (
    <AppTopBar
      title={INVOICE_COPY.title}
      subtitle={INVOICE_COPY.subtitle}
      fallbackHref={HISTORY_HREF.list}
      action={
        done ? (
          <AppIconButton
            icon={Download}
            label={screen.downloading ? INVOICE_COPY.downloading : INVOICE_COPY.download}
            onPress={screen.download}
            loading={screen.downloading}
          />
        ) : null
      }
    />
  );

  if (!invoice) {
    return (
      <AppScreen scroll wash header={header} contentStyle={styles.content}>
        <InvoicePending
          failed={screen.failed}
          errorMessage={screen.errorMessage}
          onRetry={screen.retry}
        />
      </AppScreen>
    );
  }

  const available = height - insets.top - TOP_BAR_HEIGHT - bottom - (done ? 0 : NOTE_HEIGHT);
  const density = invoiceDensity(invoice, available);

  return (
    <AppScreen
      scroll
      wash
      header={header}
      contentStyle={[styles.receipt, { paddingBottom: bottom }]}
    >
      {!done ? <AppNotice tone="info" icon={Info} body={INVOICE_COPY.activeNote} /> : null}

      <InvoiceReceipt invoice={invoice} fill density={density} />
    </AppScreen>
  );
};

export default InvoiceScreen;

const styles = StyleSheet.create({
  content: { gap: space[4], paddingTop: space[2] },
  receipt: { flexGrow: 1, gap: space[3], paddingTop: space[1] },
});
