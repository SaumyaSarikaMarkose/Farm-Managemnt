
export interface CreatePaymentDto {
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  reference?: string;
  partnerId?: string;
}

export interface UpdatePaymentDto {
  amount?: number;
  paymentDate?: string;
  paymentMethod?: string;
  reference?: string;
}

export interface PaymentFilters {
  expenseId?: string | undefined;
  partnerId?: string | undefined;
  paymentMethod?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}
