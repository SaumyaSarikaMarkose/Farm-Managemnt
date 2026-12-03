
import {
  EXPENSE_CATEGORIES,
  type CreateExpenseDto,
  type UpdateExpenseDto
} from './expense.types.js';

export function validateCreateExpense(
  data: CreateExpenseDto
): string | null {
  if (!data.title?.trim()) {
    return 'Expense title is required';
  }

  if (
    !EXPENSE_CATEGORIES.includes(data.category)
  ) {
    return 'Invalid expense category';
  }

  if (
    typeof data.amount !== 'number' ||
    !Number.isFinite(data.amount) ||
    data.amount <= 0
  ) {
    return 'Amount must be greater than zero';
  }

  if (
    !data.expenseDate ||
    Number.isNaN(Date.parse(data.expenseDate))
  ) {
    return 'A valid expense date is required';
  }

  if (
    data.description !== undefined &&
    typeof data.description !== 'string'
  ) {
    return 'Description must be a string';
  }

  return null;
}

export function validateUpdateExpense(
  data: UpdateExpenseDto
): string | null {
  if (Object.keys(data).length === 0) {
    return 'At least one field is required';
  }

  if (
    data.title !== undefined &&
    !data.title.trim()
  ) {
    return 'Expense title cannot be empty';
  }

  if (
    data.category !== undefined &&
    !EXPENSE_CATEGORIES.includes(data.category)
  ) {
    return 'Invalid expense category';
  }

  if (
    data.amount !== undefined &&
    (
      typeof data.amount !== 'number' ||
      !Number.isFinite(data.amount) ||
      data.amount <= 0
    )
  ) {
    return 'Amount must be greater than zero';
  }

  if (
    data.expenseDate !== undefined &&
    Number.isNaN(Date.parse(data.expenseDate))
  ) {
    return 'Invalid expense date';
  }

  if (
    data.description !== undefined &&
    typeof data.description !== 'string'
  ) {
    return 'Description must be a string';
  }

  return null;
}
