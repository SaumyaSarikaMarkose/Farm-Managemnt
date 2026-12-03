
import type {
  CreatePaymentDto,
  UpdatePaymentDto
} from './payment.types.js';

export function validateCreatePayment(
  data: CreatePaymentDto
): string | null {
  if (
    typeof data.amount !== 'number' ||
    !Number.isFinite(data.amount) ||
    data.amount <= 0
  ) {
    return 'Payment amount must be greater than zero';
  }

  if (
    !data.paymentDate ||
    Number.isNaN(Date.parse(data.paymentDate))
  ) {
    return 'A valid payment date is required';
  }

  if (!data.paymentMethod?.trim()) {
    return 'Payment method is required';
  }

  if (
    data.reference !== undefined &&
    typeof data.reference !== 'string'
  ) {
    return 'Reference must be a string';
  }

  if (
    data.partnerId !== undefined &&
    (
      typeof data.partnerId !== 'string' ||
      !data.partnerId.trim()
    )
  ) {
    return 'Invalid partner ID';
  }

  return null;
}

export function validateUpdatePayment(
  data: UpdatePaymentDto
): string | null {
  if (Object.keys(data).length === 0) {
    return 'At least one field is required';
  }

  if (
    data.amount !== undefined &&
    (
      typeof data.amount !== 'number' ||
      !Number.isFinite(data.amount) ||
      data.amount <= 0
    )
  ) {
    return 'Payment amount must be greater than zero';
  }

  if (
    data.paymentDate !== undefined &&
    Number.isNaN(Date.parse(data.paymentDate))
  ) {
    return 'Invalid payment date';
  }

  if (
    data.paymentMethod !== undefined &&
    !data.paymentMethod.trim()
  ) {
    return 'Payment method cannot be empty';
  }

  if (
    data.reference !== undefined &&
    typeof data.reference !== 'string'
  ) {
    return 'Reference must be a string';
  }

  return null;
}
