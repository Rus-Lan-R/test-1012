import { Field, Int, ObjectType } from '@nestjs/graphql';
import { TransactionResponse } from '../../transactions/dto/transactions.response.js';

@ObjectType()
export class AccountsResponse {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => [TransactionResponse], { nullable: false })
  transactions?: TransactionResponse[];

  @Field(() => String)
  balance!: string;

  @Field(() => String)
  available!: string;
}
