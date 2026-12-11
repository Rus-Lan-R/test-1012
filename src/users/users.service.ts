import { Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UserResponse } from './dto/user.response.js';
import type { MonthlyStatResponse } from './dto/monthly-stat.response.js';
import type { MonthlyStatRow } from './types/monthly-stat-row.type.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByName(name: string): Promise<UserResponse | null> {
    return this.prisma.user.findFirst({
      where: { name },
      select: {
        id: true,
        name: true,
      },
    });
  }

  async findMonthlyStats(
    userId: number,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<MonthlyStatResponse[]> {
    const rows = await db.$queryRaw<MonthlyStatRow[]>`
      WITH user_accounts AS (
        SELECT id, currency
        FROM accounts
        WHERE user_id = ${userId}
      ),
      movements AS (
        SELECT
          t.created_at,
          a.currency,
          t.amount AS income,
          0::numeric AS expense
        FROM transactions AS t
        JOIN user_accounts AS a ON a.id = t.account_to
        WHERE t.status = 'COMPLETED'
          AND NOT EXISTS (
            SELECT 1
            FROM user_accounts AS own
            WHERE own.id = t.account_from
          )

        UNION ALL

        SELECT
          t.created_at,
          a.currency,
          0::numeric AS income,
          t.amount AS expense
        FROM transactions AS t
        JOIN user_accounts AS a ON a.id = t.account_from
        WHERE t.status = 'COMPLETED'
          AND NOT EXISTS (
            SELECT 1
            FROM user_accounts AS own
            WHERE own.id = t.account_to
          )
      ),
      dated_movements AS (
        SELECT
          DATE_TRUNC(
            'month',
            created_at AT TIME ZONE 'UTC'
          ) AS month_start,
          currency,
          income,
          expense
        FROM movements
      )
      SELECT
        TO_CHAR(month_start, 'YYYY-MM') AS month,
        currency,
        SUM(income) AS income,
        SUM(expense) AS expense,
        COUNT(*)::integer AS count
      FROM dated_movements
      GROUP BY month_start, currency
      ORDER BY month_start DESC, currency
    `;

    return rows.map((row) => ({
      month: row.month,
      currency: row.currency,
      income: row.income.toFixed(2),
      expense: row.expense.toFixed(2),
      count: row.count,
    }));
  }
}
