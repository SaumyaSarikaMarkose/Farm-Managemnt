import type {
  CreateIncomeDto,
  UpdateIncomeDto
} from './income.types.js';

const categories = [
  'MILK_SALE',
  'COW_SALE',
  'CALF_SALE',
  'MANURE_SALE',
  'OTHER'
];

function isValidDate(value: string): boolean {
  return !Number.isNaN(new Date(value).getTime());
}

export function validateCreateIncome(data: CreateIncomeDto): void {
  if (!categories.includes(data.category)) {
    throw new Error('Invalid income category');
  }

  if (!Number.isFinite(data.amount) || data.amount <= 0) {
    throw new Error('Income amount must be greater than zero');
  }

  if (!data.incomeDate || !isValidDate(data.incomeDate)) {
    throw new Error('A valid income date is required');
  }

  if (data.partnerId !== undefined && !data.partnerId.trim()) {
    throw new Error('Invalid partner ID');
  }
}

export function validateUpdateIncome(data: UpdateIncomeDto): void {
  if (Object.keys(data).length === 0) {
    throw new Error('At least one field is required for update');
  }

  if (
    data.category !== undefined &&
    !categories.includes(data.category)
  ) {
    throw new Error('Invalid income category');
  }

  if (
    data.amount !== undefined &&
    (!Number.isFinite(data.amount) || data.amount <= 0)
  ) {
    throw new Error('Income amount must be greater than zero');
  }

  if (
    data.incomeDate !== undefined &&
    !isValidDate(data.incomeDate)
  ) {
    throw new Error('Invalid income date');
  }
}