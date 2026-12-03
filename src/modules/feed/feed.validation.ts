export class FeedError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'FeedError';
    this.statusCode = statusCode;
  }
}

export function requireString(
  value: unknown,
  field: string
): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new FeedError(`${field} is required`);
  }

  return value.trim();
}

export function requirePositiveNumber(
  value: unknown,
  field: string
): number {
  const numberValue = Number(value);

  if (
    value === undefined ||
    value === null ||
    value === '' ||
    !Number.isFinite(numberValue) ||
    numberValue <= 0
  ) {
    throw new FeedError(`${field} must be a positive number`);
  }

  return numberValue;
}

export function requireNonNegativeNumber(
  value: unknown,
  field: string
): number {
  const numberValue = Number(value);

  if (
    value === undefined ||
    value === null ||
    value === '' ||
    !Number.isFinite(numberValue) ||
    numberValue < 0
  ) {
    throw new FeedError(`${field} must be zero or greater`);
  }

  return numberValue;
}

export function parseDate(
  value: unknown,
  field: string,
  defaultToNow = false
): Date {
  if (!value && defaultToNow) {
    return new Date();
  }

  if (typeof value !== 'string' || !value.trim()) {
    throw new FeedError(`${field} is required`);
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new FeedError(`${field} is not a valid date`);
  }

  return date;
}

export function getPagination(query: {
  page?: unknown;
  limit?: unknown;
}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

  return {
    page,
    limit,
    skip: (page - 1) * limit
  };
}