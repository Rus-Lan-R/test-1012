import { Args, Query, Resolver } from '@nestjs/graphql';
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
}
