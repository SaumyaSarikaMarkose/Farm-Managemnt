import type { IncomeCategory, RecordStatus } from '../../generated/prisma/client.js';

export interface CreateIncomeDto {
  partnerId?: string;
  category: IncomeCategory;
  amount: number;
  incomeDate: string;
  description?: string;
  reference?: string;
}

export interface UpdateIncomeDto {
  category?: IncomeCategory;
  amount?: number;
  incomeDate?: string;
  description?: string;
  reference?: string;
}

export interface IncomeFilters {
  partnerId?: string | undefined;
  category?: IncomeCategory | undefined;
  status?: RecordStatus | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}