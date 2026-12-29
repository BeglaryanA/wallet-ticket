import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType('Account')
export class AccountResponse {
  @Field(() => ID)
  id!: number;

  @Field()
  currency!: string;

  @Field()
  balance!: string;

  @Field()
  available!: string;
}
