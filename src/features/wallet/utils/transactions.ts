import { brand } from '@/core/config';
import { formatPaise } from '@/shared/utils/money';

import { WALLET_COPY } from '../constants/wallet.constants';
import type { TransactionFilter, WalletTransaction } from '../types/wallet.types';

export function transactionTitle(tx: WalletTransaction): string {
  if (tx.type === 'credit') return WALLET_COPY.recharge;
  return WALLET_COPY.charging(tx.stationName ?? WALLET_COPY.unknownStation);
}

export const signedAmount = (tx: WalletTransaction) =>
  `${tx.type === 'credit' ? '+' : '-'} ${formatPaise(tx.amountPaise)}`;

const validDate = (iso: string | null) => {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
};

export function transactionDate(iso: string | null): string {
  const date = validDate(iso);
  if (!date) return '';

  const day = date.toLocaleDateString(brand.locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const time = date.toLocaleTimeString(brand.locale, { hour: 'numeric', minute: '2-digit' });
  return `${day}, ${time}`;
}

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const DAY_MS = 86_400_000;

export function dayLabel(iso: string | null, now: number = Date.now()): string {
  const date = validDate(iso);
  if (!date) return '';

  const today = new Date(now);
  const days = Math.round((startOfDay(today) - startOfDay(date)) / DAY_MS);
  if (days === 0) return WALLET_COPY.today;
  if (days === 1) return WALLET_COPY.yesterday;

  const sameYear = date.getFullYear() === today.getFullYear();
  return date.toLocaleDateString(brand.locale, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function monthLabel(iso: string | null): string {
  const date = validDate(iso);
  if (!date) return '';
  return date.toLocaleDateString(brand.locale, { month: 'long', year: 'numeric' });
}

export const filterTransactions = (list: WalletTransaction[], filter: TransactionFilter) =>
  filter === 'all' ? list : list.filter(tx => tx.type === filter);

export type TransactionSection = { title: string; data: WalletTransaction[] };

export function recentStamp(iso: string | null, now: number = Date.now()): string {
  const date = validDate(iso);
  if (!date) return '';

  const time = date.toLocaleTimeString(brand.locale, { hour: 'numeric', minute: '2-digit' });
  return `${dayLabel(iso, now)}, ${time}`;
}

function groupBy(
  list: WalletTransaction[],
  label: (tx: WalletTransaction) => string,
): TransactionSection[] {
  const sections: TransactionSection[] = [];
  for (const tx of list) {
    const title = label(tx);
    const last = sections.at(-1);
    if (last && last.title === title) last.data.push(tx);
    else sections.push({ title, data: [tx] });
  }
  return sections;
}

export const groupByMonth = (list: WalletTransaction[]) =>
  groupBy(list, tx => monthLabel(tx.createdAt));
