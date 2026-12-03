
export const EXPENSE_CATEGORIES = [
  'FEED',
  'MEDICINE',
  'VETERINARY',
  'BREEDING',
  'SALARY',
  'UTILITIES',
  'LABOUR',
  'TRANSPORTATION',
  'AGRICULTURE',
  'CLEANING',
  'ADMINISTRATION',
  'EQUIPMENT',
  'MAINTENANCE',
  'OTHER'
] as const;

export type ExpenseCategory =
  (typeof EXPENSE_CATEGORIES)[number];

export type ExpenseStatus =
  | 'DRAFT'
  | 'APPROVED'
  | 'REJECTED'
  | 'VOIDED';

export interface CreateExpenseDto {
  title: string;
  description?: string;
  category: ExpenseCategory;
  amount: number;
  expenseDate: string;
}

export interface UpdateExpenseDto {
  title?: string;
  description?: string;
  category?: ExpenseCategory;
  amount?: number;
  expenseDate?: string;
}

export interface ExpenseFilters {
  status?: ExpenseStatus | undefined;
  category?: ExpenseCategory | undefined;
  search?: string | undefined;
  startDate?: string | undefined;
  endDate?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}
