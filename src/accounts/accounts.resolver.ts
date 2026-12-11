import { Args, Int, Parent, ResolveField, Resolver } from '@nestjs/graphql';

import { AccountsService } from './accounts.service.js';
import { AccountsResponse } from './dto/accounts.response.js';
import { TransactionResponse } from '../transactions/dto/transactions.response.js';

@Resolver(() => AccountsResponse)
export class AccountsResolver {
  constructor(private readonly accountsService: AccountsService) {}

  @ResolveField(() => [TransactionResponse])
  transactions(
    @Parent() account: AccountsResponse,
    @Args('first', {
      type: () => Int,
      defaultValue: 50,
    })
    first: number,
    @Args('afterId', {
      type: () => Int,
      nullable: true,
    })
    afterId?: number | null,
  ): Promise<TransactionResponse[]> {
    return this.accountsService.findTransactions(
      account.id,
      first,
      afterId ?? undefined,
    );
  }
}
