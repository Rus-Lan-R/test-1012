import {
  Field,
  GraphQLISODateTime,
  Int,
  ObjectType,
  registerEnumType,
} from '@nestjs/graphql';
import { TransactionStatus } from '../../generated/prisma/enums.js';

registerEnumType(TransactionStatus, {
  name: 'TransactionStatus',
});

@ObjectType()
export class TransactionResponse {
  @Field(() => Int)
  id!: number;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => String)
  amount!: string;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;
}
