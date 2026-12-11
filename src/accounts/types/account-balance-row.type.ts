import { Prisma } from '../../generated/prisma/client.js';

export interface AccountBalanceRow {
  id: number;
  currency: string;
  balance: Prisma.Decimal;
  available: Prisma.Decimal;
  invalidHold: boolean;
}
