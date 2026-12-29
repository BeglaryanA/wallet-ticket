import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.ts';
import { UserResponse } from '../dto/response/index.ts';
import { AccountTotals } from './types.ts';

@Injectable()
export class AccountService {
  constructor(private readonly prisma: PrismaService) {}

  async getUserWithAccounts(name: string): Promise<UserResponse | null> {
    const user = await this.prisma.user.findFirst({ where: { name } });
    if (!user) return null;

    const rows = await this.getAccountTotals(user.id);

    return {
      name: user.name,
      accounts: rows.map((r) => {
        const balance = r.incoming.minus(r.outgoing);
        return {
          id: r.id,
          currency: r.currency,
          balance: balance.toFixed(2),
          available: balance.minus(r.held).toFixed(2),
        };
      }),
    };
  }

  private getAccountTotals(userId: number): Promise<AccountTotals[]> {
    return this.prisma.$queryRaw<AccountTotals[]>`
      SELECT a.id,
             a.currency,
             COALESCE(SUM(t.amount) FILTER (
               WHERE t.status = 'COMPLETED' AND t.account_to = a.id
             ), 0) AS incoming,
             COALESCE(SUM(t.amount) FILTER (
               WHERE t.status = 'COMPLETED' AND t.account_from = a.id
             ), 0) AS outgoing,
             COALESCE(SUM(t.amount) FILTER (
               WHERE t.status = 'HELD' AND t.account_from = a.id
                 AND NOT EXISTS (
                   SELECT 1 FROM transactions c
                   WHERE c.parent_id = t.id
                     AND c.status IN ('COMPLETED', 'FAILED')
                 )
             ), 0) AS held
      FROM accounts a
      LEFT JOIN transactions t ON t.account_to = a.id OR t.account_from = a.id
      WHERE a.user_id = ${userId}
      GROUP BY a.id
      ORDER BY a.id
    `;
  }
}
