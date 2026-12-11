import type { Prisma } from '../../generated/prisma/client.js';

export interface MonthlyStatRow {
  month: string;
  currency: string;
  income: Prisma.Decimal;
  expense: Prisma.Decimal;
  count: number;
}
