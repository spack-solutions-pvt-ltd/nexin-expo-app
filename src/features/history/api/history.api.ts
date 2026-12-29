import { File, Paths } from 'expo-file-system';

import { api, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import { toSession, toInvoice } from '../mappers/history.mapper';
import type { ChargingSession, Invoice, InvoiceDto, SessionDto } from '../types/history.types';

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46];

// "%PDF"

export const isPdf = (bytes: Uint8Array): boolean => PDF_MAGIC.every((b, i) => bytes[i] === b);

// The server sent a JSON error instead of a PDF; read its `message`.
export const messageIn = (bytes: Uint8Array): string | null => {
  const text = String.fromCharCode(...bytes.slice(0, 2000));
  try {
    const body = JSON.parse(text) as { message?: unknown };
    return typeof body.message === 'string' && body.message.trim() ? body.message.trim() : null;
  } catch {
    return null;
  }
};

export const invoiceNotPdf = (message: string | null) =>
  Object.assign(new Error(message ?? 'The invoice file is not a PDF'), {
    name: 'InvoiceNotPdf',
    serverMessage: message,
  });

export const isInvoiceNotPdf = (
  error: unknown,
): error is Error & { serverMessage: string | null } =>
  error instanceof Error && error.name === 'InvoiceNotPdf';

export const historyApi = {
  getSessions: async (): Promise<ChargingSession[]> => {
    const res = await api.get<Envelope<{ transactions?: SessionDto[] | null } | null>>(
      ENDPOINTS.CHARGING.HISTORY,
    );
    return (unwrap(res)?.transactions ?? []).map(toSession);
  },

  getInvoice: async (transactionId: string): Promise<Invoice> => {
    const res = await api.get<Envelope<InvoiceDto>>(ENDPOINTS.INVOICE.SUMMARY(transactionId));
    return toInvoice(unwrap(res));
  },

  // Only real PDF bytes are saved, so an error page never becomes a broken .pdf.
  downloadInvoicePdf: async (transactionId: string, fileName: string): Promise<string> => {
    const res = await api.get<ArrayBuffer>(ENDPOINTS.INVOICE.PDF(transactionId), {
      responseType: 'arraybuffer',
      headers: { Accept: 'application/pdf' },
    });
    const bytes = new Uint8Array(res.data);
    if (!isPdf(bytes)) throw invoiceNotPdf(messageIn(bytes));

    const file = new File(Paths.cache, fileName);
    file.create({ overwrite: true });
    await file.write(bytes);
    return file.uri;
  },
};
