import api from "./api";

export interface Payment {
  paymentId?: number;
  userId?: number;
  amount?: number;
  totalAmount?: number;
  price?: number;
  currency?: string;
  status?: string;
  plan?: string;
  provider?: string;
  orderId?: string;
  providerTxnRef?: string;
  providerTransactionNo?: string;
  providerResponseCode?: string;
  description?: string;
  createdAt?: string;
  paidAt?: string;
}

export interface PaymentsResponse {
  success?: boolean;
  message?: string;
  data?: Payment[];
}

const normalizeList = (payload: unknown): Payment[] => {
  if (Array.isArray(payload)) return payload as Payment[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (Array.isArray(obj.data)) return obj.data as Payment[];
  }
  return [];
};

export const paymentService = {
  getPayments: async (): Promise<Payment[]> => {
    const res = await api.get("/api/Payment");
    return normalizeList(res.data);
  },
};

export default paymentService;
