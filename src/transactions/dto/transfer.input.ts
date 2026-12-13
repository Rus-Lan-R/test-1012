import { Field, InputType, Int } from '@nestjs/graphql';

@InputType()
export class TransferInput {
  @Field(() => Int)
  accountFromId!: number;

  @Field(() => Int)
  accountToId!: number;

  @Field(() => String)
  amount!: string;
}
