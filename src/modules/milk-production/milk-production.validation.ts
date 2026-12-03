import { AppError } from './milk-production.types.js';

type UnknownObject = Record<string, unknown>;

function isObject(value: unknown): value is UnknownObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateMilkAmount(value: unknown, field: string): number {
  const amount = Number(value);

  if (
    value === undefined ||
    value === null ||
    value === '' ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount > 999999
  ) {
    throw new AppError(400, `${field} must be a valid non-negative number.`);
  }

  return amount;
}

export function validateCreateMilkProduction(body: unknown) {
  if (!isObject(body)) {
    throw new AppError(400, 'Invalid request body.');
  }

  const cowId = body.cowId;
  const productionDate = body.productionDate;

  if (typeof cowId !== 'string' || !cowId.trim()) {
    throw new AppError(400, 'Cow ID is required.');
  }

  if (
    typeof productionDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(productionDate)
  ) {
    throw new AppError(400, 'Production date must use YYYY-MM-DD format.');
  }

  const parsedDate = new Date(`${productionDate}T00:00:00.000Z`);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== productionDate
  ) {
    throw new AppError(400, 'Invalid production date.');
  }

  const morningMilk = validateMilkAmount(body.morningMilk, 'Morning milk');
  const eveningMilk = validateMilkAmount(body.eveningMilk, 'Evening milk');

  if (morningMilk === 0 && eveningMilk === 0) {
    throw new AppError(400, 'At least one milk production amount must be greater than zero.');
  }

  if (
    body.notes !== undefined &&
    body.notes !== null &&
    typeof body.notes !== 'string'
  ) {
    throw new AppError(400, 'Notes must be a string.');
  }

 return {
  cowId: cowId.trim(),
  productionDate,
  morningMilk,
  eveningMilk,
  ...(typeof body.notes === 'string' && body.notes.trim()
    ? { notes: body.notes.trim() }
    : {})
};
}

export function validateUpdateMilkProduction(body: unknown) {
  if (!isObject(body)) {
    throw new AppError(400, 'Invalid request body.');
  }

  const data: {
    productionDate?: string;
    morningMilk?: number;
    eveningMilk?: number;
    notes?: string | null;
  } = {};

  if (body.productionDate !== undefined) {
    if (
      typeof body.productionDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.productionDate)
    ) {
      throw new AppError(400, 'Production date must use YYYY-MM-DD format.');
    }

    const date = new Date(`${body.productionDate}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== body.productionDate
    ) {
      throw new AppError(400, 'Invalid production date.');
    }

    data.productionDate = body.productionDate;
  }

  if (body.morningMilk !== undefined) {
    data.morningMilk = validateMilkAmount(body.morningMilk, 'Morning milk');
  }

  if (body.eveningMilk !== undefined) {
    data.eveningMilk = validateMilkAmount(body.eveningMilk, 'Evening milk');
  }

 if (body.notes !== undefined) {
  if (body.notes !== null && typeof body.notes !== 'string') {
    throw new AppError(400, 'Notes must be a string or null.');
  }

  data.notes = body.notes === null
    ? null
    : body.notes.trim() || null;
}

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'At least one field must be provided for update.');
  }

  return data;
}

export function validateDateQuery(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new AppError(400, `${field} must use YYYY-MM-DD format.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new AppError(400, `Invalid ${field}.`);
  }

  return value;
}