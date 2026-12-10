import { Injectable } from '@nestjs/common';
import { UserResponse } from './dto/user.response.js';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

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
                amount: true,
                createdAt: true,
              },
            },
            outgoing: {
              select: {
                id: true,
                amount: true,
                createdAt: true,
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

        return {
          id: account.id,
          currency: account.currency,
          transactions: transactions.map((transaction) => ({
            amount: transaction.amount.toFixed(2),
            createdAt: transaction.createdAt,
          })),
        };
      }),
    };
  }
}
