import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

import {
  Prisma,
  TransactionStatus,
  type Account,
} from '../generated/prisma/client.js';

import { PrismaService } from '../prisma/prisma.service.js';
import type { DepositInput } from './dto/deposit.input.js';
import type { TransactionResponse } from './dto/transactions.response.js';
import { AccountsService } from '../accounts/accounts.service.js';
import { WithdrawInput } from './dto/withdraw.input.js';
import { TransferInput } from './dto/transfer.input.js';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accountsService: AccountsService,
  ) {}

  private parseAmount(value: string): Prisma.Decimal {
    if (
      typeof value !== 'string' ||
      value.trim() !== value ||
      !/^(0|[1-9]\d{0,15})(\.\d{1,2})?$/.test(value)
    ) {
      throw new BadRequestException(
        'amount must be a decimal string with up to 16 integer digits and 2 decimal places',
      );
    }

    const amount = new Prisma.Decimal(value);

    if (amount.lte(0)) {
      throw new BadRequestException('amount must be greater than zero');
    }

    return amount;
  }

  async deposit(input: DepositInput): Promise<TransactionResponse> {
    if (
      !Number.isInteger(input.accountId) ||
      input.accountId < 1 ||
      input.accountId > 2_147_483_647
    ) {
      throw new BadRequestException('accountId must be a positive integer');
    }

    const amount = this.parseAmount(input.amount);

    return this.prisma.$transaction(async (tx) => {
      const accounts = await tx.$queryRaw<{ id: number }[]>`
        SELECT id
        FROM accounts
        WHERE id = ${input.accountId}
        FOR UPDATE
      `;

      if (accounts.length === 0) {
        throw new NotFoundException('Account not found');
      }

      const transaction = await tx.transaction.create({
        data: {
          accountFromId: null,
          accountToId: input.accountId,
          amount,
          status: TransactionStatus.COMPLETED,
          parentId: null,
          createdAt: new Date(),
        },
        select: {
          id: true,
          status: true,
          amount: true,
          createdAt: true,
        },
      });

      return {
        id: transaction.id,
        status: transaction.status,
        amount: transaction.amount.toFixed(2),
        createdAt: transaction.createdAt,
      };
    });
  }

  async withdraw(input: WithdrawInput): Promise<TransactionResponse> {
    if (
      !Number.isInteger(input.accountId) ||
      input.accountId < 1 ||
      input.accountId > 2_147_483_647
    ) {
      throw new BadRequestException('accountId must be a positive integer');
    }

    const amount = this.parseAmount(input.amount);

    return this.prisma.$transaction(async (tx) => {
      const accounts = await tx.$queryRaw<{ id: number; userId: number }[]>`
      SELECT id, user_id AS "userId"
      FROM accounts
      WHERE id = ${input.accountId}
      FOR UPDATE
    `;

      const account = accounts[0];

      if (!account) {
        throw new NotFoundException('Account not found');
      }

      const summaries = await this.accountsService.findForUser(
        account.userId,
        tx,
      );

      const summary = summaries.find((item) => item.id === account.id);

      if (!summary) {
        throw new InternalServerErrorException(
          'Account balance could not be calculated',
        );
      }

      const available = new Prisma.Decimal(summary.available);

      if (available.lt(amount)) {
        throw new BadRequestException('Insufficient available funds');
      }

      const transaction = await tx.transaction.create({
        data: {
          accountFromId: account.id,
          accountToId: null,
          amount,
          status: TransactionStatus.COMPLETED,
          parentId: null,
          createdAt: new Date(),
        },
        select: {
          id: true,
          status: true,
          amount: true,
          createdAt: true,
        },
      });

      return {
        id: transaction.id,
        status: transaction.status,
        amount: transaction.amount.toFixed(2),
        createdAt: transaction.createdAt,
      };
    });
  }

  async transfer(input: TransferInput): Promise<TransactionResponse> {
    const ids = [input.accountFromId, input.accountToId];

    if (
      ids.some((id) => !Number.isInteger(id) || id < 1 || id > 2_147_483_647)
    ) {
      throw new BadRequestException('Account IDs must be positive integers');
    }

    if (input.accountFromId === input.accountToId) {
      throw new BadRequestException(
        'Source and destination accounts must be different',
      );
    }

    const amount = this.parseAmount(input.amount);

    return this.prisma.$transaction(async (tx) => {
      const accounts = await tx.$queryRaw<Account[]>`
      SELECT id, user_id AS "userId", currency
      FROM accounts
      WHERE id IN (
        ${input.accountFromId},
        ${input.accountToId}
      )
      ORDER BY id
      FOR UPDATE
    `;

      const from = accounts.find(
        (account) => account.id === input.accountFromId,
      );

      const to = accounts.find((account) => account.id === input.accountToId);

      if (!from || !to) {
        throw new NotFoundException('Account not found');
      }

      if (from.currency !== to.currency) {
        throw new BadRequestException('Accounts must have the same currency');
      }

      const summaries = await this.accountsService.findForUser(from.userId, tx);

      const summary = summaries.find((account) => account.id === from.id);

      if (!summary) {
        throw new InternalServerErrorException(
          'Account balance could not be calculated',
        );
      }

      const available = new Prisma.Decimal(summary.available);

      if (available.lt(amount)) {
        throw new BadRequestException('Insufficient available funds');
      }

      const transaction = await tx.transaction.create({
        data: {
          accountFromId: from.id,
          accountToId: to.id,
          amount,
          status: TransactionStatus.COMPLETED,
          parentId: null,
          createdAt: new Date(),
        },
        select: {
          id: true,
          status: true,
          amount: true,
          createdAt: true,
        },
      });

      return {
        id: transaction.id,
        status: transaction.status,
        amount: transaction.amount.toFixed(2),
        createdAt: transaction.createdAt,
      };
    });
  }
}
