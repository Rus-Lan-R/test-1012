import { Field, GraphQLISODateTime, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class TransactionResponse {
  @Field(() => String)
  amount!: string;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
}
