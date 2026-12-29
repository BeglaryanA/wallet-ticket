import { Module } from '@nestjs/common';
import { AccountResolver } from './account.resolver.ts';
import { AccountService } from './account.service.ts';

@Module({
  providers: [AccountResolver, AccountService],
})
export class AccountModule {}
