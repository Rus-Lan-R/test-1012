import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AccountsResponse } from './dto/accounts.response.js';
import type { AccountBalanceRow } from './types/account-balance-row.type.js';
import { TransactionResponse } from '../transactions/dto/transactions.response.js';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findForUser(
    userId: number,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<AccountsResponse[]> {
    const rows = await db.$queryRaw<AccountBalanceRow[]>`
      WITH user_accounts AS (
        SELECT id, currency
        FROM accounts
        WHERE user_id = ${userId}
      ),
      posted_entries AS (
        SELECT t.account_to AS account_id, t.amount
        FROM transactions AS t
        JOIN user_accounts AS a ON a.id = t.account_to
        WHERE t.status = 'COMPLETED'

        UNION ALL

        SELECT t.account_from AS account_id, -t.amount
        FROM transactions AS t
        JOIN user_accounts AS a ON a.id = t.account_from
        WHERE t.status = 'COMPLETED'
      ),
      balances AS (
        SELECT account_id, SUM(amount) AS balance
        FROM posted_entries
        GROUP BY account_id
      ),
      hold_remainders AS (
        SELECT
          h.id,
          h.account_from AS account_id,
          h.amount - COALESCE(SUM(c.amount), 0) AS remaining
        FROM transactions AS h
        JOIN user_accounts AS a ON a.id = h.account_from
        LEFT JOIN transactions AS c
          ON c.parent_id = h.id
          AND c.account_from = h.account_from
          AND c.status IN ('COMPLETED', 'FAILED')
        WHERE h.status = 'HELD'
        GROUP BY h.id, h.account_from, h.amount
      ),
      reserves AS (
        SELECT
          account_id,
          SUM(remaining) AS reserved,
          BOOL_OR(remaining < 0) AS invalid
        FROM hold_remainders
        GROUP BY account_id
      )
      SELECT
        a.id,
        a.currency,
        COALESCE(b.balance, 0) AS balance,
        COALESCE(b.balance, 0)
          - COALESCE(r.reserved, 0) AS available,
        COALESCE(r.invalid, false) AS "invalidHold"
      FROM user_accounts AS a
      LEFT JOIN balances AS b ON b.account_id = a.id
      LEFT JOIN reserves AS r ON r.account_id = a.id
      ORDER BY a.id
    `;

    return rows.map((row) => {
      if (row.invalidHold) {
        throw new Error(`Invalid hold resolution for account ${row.id}`);
      }

      return {
        id: row.id,
        currency: row.currency,
        balance: row.balance.toFixed(2),
        available: row.available.toFixed(2),
      };
    });
  }

  async findTransactions(
    accountId: number,
    first = 50,
    afterId?: number,
  ): Promise<TransactionResponse[]> {
    if (!Number.isInteger(first) || first < 1 || first > 100) {
      throw new BadRequestException('first must be between 1 and 100');
    }

    const where = {
      OR: [{ accountFromId: accountId }, { accountToId: accountId }],
    };

    if (afterId !== undefined) {
      if (!Number.isInteger(afterId) || afterId < 1) {
        throw new BadRequestException('afterId must be a positive integer');
      }

      const cursor = await this.prisma.transaction.findFirst({
        where: { ...where, id: afterId },
        select: { id: true },
      });

      if (!cursor) {
        throw new BadRequestException('Cursor does not belong to this account');
      }
    }

    const rows = await this.prisma.transaction.findMany({
      where,
      select: {
        id: true,
        status: true,
        amount: true,
        createdAt: true,
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: first,
      ...(afterId === undefined ? {} : { cursor: { id: afterId }, skip: 1 }),
    });

    return rows.map((row) => ({
      id: row.id,
      status: row.status,
      amount: row.amount.toFixed(2),
      createdAt: row.createdAt,
    }));
  }
}
