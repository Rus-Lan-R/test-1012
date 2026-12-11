import {
  Args,
  Int,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';

import { AccountsService } from '../accounts/accounts.service.js';
import { AccountsResponse } from '../accounts/dto/accounts.response.js';
import { UserResponse } from './dto/user.response.js';
import { MonthlyStatResponse } from './dto/monthly-stat.response.js';
import { UsersService } from './users.service.js';

@Resolver(() => UserResponse)
export class UsersResolver {
  constructor(
    private readonly usersService: UsersService,
    private readonly accountsService: AccountsService,
  ) {}

  @Query(() => UserResponse, { nullable: true })
  user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserResponse | null> {
    return this.usersService.findByName(name);
  }

  @ResolveField(() => [AccountsResponse])
  async accounts(
    @Parent() user: UserResponse,
    @Args('id', { type: () => Int, nullable: true })
    id?: number | null,
  ): Promise<AccountsResponse[]> {
    const accounts = await this.accountsService.findForUser(user.id);

    return id == null
      ? accounts
      : accounts.filter((account) => account.id === id);
  }

  @ResolveField(() => [MonthlyStatResponse])
  monthlyStats(@Parent() user: UserResponse): Promise<MonthlyStatResponse[]> {
    return this.usersService.findMonthlyStats(user.id);
  }
}
