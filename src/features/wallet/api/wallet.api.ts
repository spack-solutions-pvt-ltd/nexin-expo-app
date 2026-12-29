import { api, toPage, unwrap, type Envelope, type Page } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import type { CheckoutSuccess } from '@/core/payments';

import { toTransaction, toActiveCoupons, toPaymentOrder } from '../mappers/wallet.mapper';
import type {
  Coupon,
  CouponDto,
  PaymentOrder,
  PaymentOrderDto,
  WalletTransaction,
  WalletTransactionDto,
} from '../types/wallet.types';

export const walletApi = {
  getTransactions: async (page: number, limit: number): Promise<Page<WalletTransaction>> => {
    const res = await api.get<Envelope<WalletTransactionDto[] | null>>(
      ENDPOINTS.WALLET.TRANSACTIONS,
      { params: { page, limit } },
    );
    const raw = toPage(res);
    return { ...raw, items: raw.items.map(toTransaction) };
  },

  getCoupons: async (): Promise<Coupon[]> => {
    const res = await api.get<Envelope<CouponDto[] | null>>(ENDPOINTS.WALLET.COUPONS);
    return toActiveCoupons(unwrap(res) ?? []);
  },

  // The API takes the top-up in rupees.
  createOrder: async (amountPaise: number, couponId: string | null): Promise<PaymentOrder> => {
    const res = await api.post<Envelope<PaymentOrderDto>>(ENDPOINTS.WALLET.ORDER, {
      amount: amountPaise / 100,
      couponId,
    });
    return toPaymentOrder(unwrap(res));
  },

  verifyPayment: async (payment: CheckoutSuccess): Promise<void> => {
    await api.post(ENDPOINTS.WALLET.VERIFY, {
      razorpay_payment_id: payment.paymentId,
      razorpay_order_id: payment.orderId,
      razorpay_signature: payment.signature,
    });
  },
};
