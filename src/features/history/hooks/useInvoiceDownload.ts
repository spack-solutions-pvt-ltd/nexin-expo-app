import { getErrorMessage, isApiError, statusOf } from '@/core/api';
import { log } from '@/core/log';
import { useAction } from '@/core/request';
import { toast } from '@/shared/utils/toast';

import { historyApi, isInvoiceNotPdf } from '../api/history.api';
import { INVOICE_COPY } from '../constants/history.constants';
import { invoiceFileName } from '../utils/history';
import { sharePdf } from '../utils/share';

// The share sheet is the confirmation; the driver saves the PDF from there.
export const useInvoiceDownload = () => {
  const download = useAction(historyApi.downloadInvoicePdf);

  const save = async (id: string, transactionId: string | null) => {
    if (download.isPending) return;

    let uri: string;
    try {
      uri = await download.run(id, invoiceFileName(transactionId, id));
    } catch (error) {
      log.warn('invoice download failed', { error: String(error), status: statusOf(error) });
      toast.error(downloadMessage(error));
      return;
    }

    const shared = await sharePdf(uri, INVOICE_COPY.pdfTitle);
    if (shared === 'unavailable') toast.info(INVOICE_COPY.needsUpdate);
  };

  return {
    downloading: download.isPending,
    download: (id: string, transactionId: string | null) => void save(id, transactionId),
  };
};

function downloadMessage(error: unknown): string {
  if (statusOf(error) === 404) return INVOICE_COPY.notReady;
  if (isInvoiceNotPdf(error)) return error.serverMessage ?? INVOICE_COPY.downloadError;
  if (isApiError(error) && (error.kind === 'network' || error.kind === 'timeout')) {
    return getErrorMessage(error);
  }
  return INVOICE_COPY.downloadError;
}
