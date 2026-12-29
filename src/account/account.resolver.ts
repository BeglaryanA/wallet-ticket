import { Args } from '@nestjs/graphql';
import { Query, Resolver } from '@nestjs/graphql';
import { GetUserArgs } from '../dto/request/get-user.args.ts';
import { UserResponse } from '../dto/response/user.response.ts';
import { AccountService } from './account.service.ts';

@Resolver(() => UserResponse)
export class AccountResolver {
  constructor(private readonly accounts: AccountService) {}

  @Query(() => UserResponse, { name: 'user', nullable: true })
  user(@Args() { name }: GetUserArgs): Promise<UserResponse | null> {
    return this.accounts.getUserWithAccounts(name);
  }
}
