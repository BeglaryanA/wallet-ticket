import { Field, ObjectType } from '@nestjs/graphql';
import { AccountResponse } from './account.response.js';

@ObjectType('User')
export class UserResponse {
  @Field()
  name!: string;

  @Field(() => [AccountResponse])
  accounts!: AccountResponse[];
}
