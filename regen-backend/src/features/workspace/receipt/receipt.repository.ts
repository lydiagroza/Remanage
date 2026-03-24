import { Injectable, Logger } from '@nestjs/common';
import { Prisma, Receipt } from '@prisma/client';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';

@Injectable()
export class ReceiptRepository extends BaseRepository<
  Receipt,
  Prisma.ReceiptDelegate,
  'receipt',
  Prisma.ReceiptCreateArgs,
  Prisma.ReceiptUpdateArgs,
  Prisma.ReceiptDeleteArgs,
  Prisma.ReceiptWhereInput,
  Prisma.ReceiptOrderByWithRelationInput
> {
  constructor(prisma: PrismaService) {
    super('receipt', prisma, new Logger(ReceiptRepository.name));
  }
}
