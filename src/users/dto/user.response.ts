import { Field, ObjectType } from '@nestjs/graphql';
import { AccountsResponse } from '../../accounts/dto/accounts.response.js';

@ObjectType()
export class UserResponse {
  @Field(() => String)
  name!: string;

  @Field(() => [AccountsResponse])
  accounts!: AccountsResponse[];
}
