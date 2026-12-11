import { Field, HideField, ObjectType } from '@nestjs/graphql';
import { AccountsResponse } from '../../accounts/dto/accounts.response.js';
import { MonthlyStatResponse } from './monthly-stat.response.js';

@ObjectType()
export class UserResponse {
  @HideField()
  id!: number;

  @Field(() => String)
  name!: string;

  @Field(() => [AccountsResponse], { nullable: false })
  accounts?: AccountsResponse[];

  @Field(() => [MonthlyStatResponse], { nullable: false })
  monthlyStats?: MonthlyStatResponse[];
}
