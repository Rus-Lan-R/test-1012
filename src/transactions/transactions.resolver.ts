import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { TransactionsService } from './transactions.service.js';
import { DepositInput } from './dto/deposit.input.js';
import { TransactionResponse } from './dto/transactions.response.js';
import { WithdrawInput } from './dto/withdraw.input.js';
import { TransferInput } from './dto/transfer.input.js';

@Resolver(() => TransactionResponse)
export class TransactionsResolver {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Mutation(() => TransactionResponse)
  deposit(
    @Args('input', { type: () => DepositInput })
    input: DepositInput,
  ): Promise<TransactionResponse> {
    return this.transactionsService.deposit(input);
  }

  @Mutation(() => TransactionResponse)
  withdraw(
    @Args('input', { type: () => WithdrawInput })
    input: WithdrawInput,
  ): Promise<TransactionResponse> {
    return this.transactionsService.withdraw(input);
  }

  @Mutation(() => TransactionResponse)
  transfer(
    @Args('input', { type: () => TransferInput })
    input: TransferInput,
  ): Promise<TransactionResponse> {
    return this.transactionsService.transfer(input);
  }
}
