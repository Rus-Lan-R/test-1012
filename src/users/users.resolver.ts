import {
  Args,
  Int,
  Parent,
  Query,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';

import { AccountsResponse } from '../accounts/dto/accounts.response.js';
import { UserResponse } from './dto/user.response.js';
import { UsersService } from './users.service.js';

@Resolver(() => UserResponse)
export class UsersResolver {
  constructor(private readonly usersService: UsersService) {}

  @Query(() => UserResponse, { nullable: true })
  async user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserResponse | null> {
    return this.usersService.findByName(name);
  }

  @ResolveField(() => [AccountsResponse])
  accounts(
    @Parent() user: UserResponse,
    @Args('id', { type: () => Int, nullable: true })
    id?: number | null,
  ): AccountsResponse[] {
    return id == null
      ? user.accounts
      : user.accounts.filter((account) => account.id === id);
  }
}
