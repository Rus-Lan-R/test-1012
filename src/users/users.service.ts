import { Injectable } from '@nestjs/common';
import { UserResponse } from './dto/user.response.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  Prisma,
  Transaction,
  TransactionStatus,
} from '../generated/prisma/client.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private sumCompleted(
    transactions: Pick<Transaction, 'status' | 'amount'>[],
  ): Prisma.Decimal {
    return transactions.reduce((total, transaction) => {
      if (transaction.status !== TransactionStatus.COMPLETED) {
        return total;
      }

      return total.plus(transaction.amount);
    }, new Prisma.Decimal('0'));
  }

  private sumActiveHolds(
    outgoing: Pick<Transaction, 'id' | 'parentId' | 'status' | 'amount'>[],
  ): Prisma.Decimal {
    const resolvedByHold = new Map<number, Prisma.Decimal>();

    for (const transaction of outgoing) {
      const isResolution =
        transaction.status === TransactionStatus.COMPLETED ||
        transaction.status === TransactionStatus.FAILED;

      if (transaction.parentId === null || !isResolution) {
        continue;
      }

      const resolved =
        resolvedByHold.get(transaction.parentId) ?? new Prisma.Decimal('0');

      resolvedByHold.set(
        transaction.parentId,
        resolved.plus(transaction.amount),
      );
    }

    return outgoing.reduce((total, transaction) => {
      if (transaction.status !== TransactionStatus.HELD) {
        return total;
      }

      const resolved =
        resolvedByHold.get(transaction.id) ?? new Prisma.Decimal('0');

      const remaining = transaction.amount.minus(resolved);

      if (remaining.isNegative()) {
        throw new Error(`Resolved amount exceeds hold ${transaction.id}`);
      }

      return total.plus(remaining);
    }, new Prisma.Decimal('0'));
  }

  async findByName(name: string): Promise<UserResponse | null> {
    const user = await this.prisma.user.findFirst({
      where: { name },
      select: {
        name: true,
        accounts: {
          select: {
            id: true,
            currency: true,
            incoming: {
              select: {
                id: true,
                status: true,
                amount: true,
                createdAt: true,
                parentId: true,
              },
            },
            outgoing: {
              select: {
                id: true,
                status: true,
                amount: true,
                createdAt: true,
                parentId: true,
              },
            },
          },
        },
      },
    });

    if (user === null) {
      return null;
    }

    return {
      name: user.name,
      accounts: user.accounts.map((account) => {
        const combined = [...account.incoming, ...account.outgoing];

        const uniqueById = new Map(
          combined.map((transaction) => [transaction.id, transaction] as const),
        );

        const transactions = [...uniqueById.values()];

        transactions.sort(
          (a, b) =>
            b.createdAt.getTime() - a.createdAt.getTime() || b.id - a.id,
        );

        const incomingTotal = this.sumCompleted(account.incoming);
        const outgoingTotal = this.sumCompleted(account.outgoing);

        const balance = incomingTotal.minus(outgoingTotal);

        const activeHolds = this.sumActiveHolds(account.outgoing);

        const available = balance.minus(activeHolds);

        return {
          id: account.id,
          currency: account.currency,
          balance: balance.toFixed(2),
          available: available.toFixed(2),
          transactions: transactions.map((transaction) => ({
            status: transaction.status,
            amount: transaction.amount.toFixed(2),
            createdAt: transaction.createdAt,
          })),
        };
      }),
    };
  }
}
