export interface CreateMilkProductionInput {
  cowId: string;
  productionDate: string;
  morningMilk: number;
  eveningMilk: number;
  notes?: string;
}

export interface UpdateMilkProductionInput {
  productionDate?: string;
  morningMilk?: number;
  eveningMilk?: number;
  notes?: string | null;
}

export interface MilkProductionFilters {
  cowId?: string;
  fromDate?: string;
  toDate?: string;
  page: number;
  limit: number;
}

export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}