import { Prisma } from '../../generated/prisma/client.ts';

export interface AccountTotals {
  id: number;
  currency: string;
  incoming: Prisma.Decimal;
  outgoing: Prisma.Decimal;
  held: Prisma.Decimal;
}
