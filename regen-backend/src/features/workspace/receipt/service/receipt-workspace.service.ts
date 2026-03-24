import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { zodToRegisterResource } from 'src/common/utils/zod-to-fields.util';
import {
  GetReceiptsByWorkspaceRequest,
  ReceiptWhereSchema,
  ReceiptWorkspaceResponse,
} from 'src/features/workspace/receipt/contracts';
import { ReceiptRepository } from 'src/features/workspace/receipt/receipt.repository';
import { QueryBuilderService } from 'src/infrastructure/query-builder/query-builder.service';

@Injectable()
export class ReceiptWorkspaceService {
  private readonly logger = new Logger(ReceiptWorkspaceService.name);

  constructor(
    private readonly receiptRepository: ReceiptRepository,
    private readonly queryBuilderService: QueryBuilderService,
  ) {
    this.queryBuilderService.registerResource('receipt', {
      fields: zodToRegisterResource(ReceiptWhereSchema),
    });
  }

  async getWorkspaceReceipts(
    workspaceId: string,
    queryParams: GetReceiptsByWorkspaceRequest,
  ): Promise<ErrorOr<ReceiptWorkspaceResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('receipt', queryParams);
      const queryWhere = prismaQuery.where as Prisma.ReceiptWhereInput | undefined;
      const where: Prisma.ReceiptWhereInput = queryWhere
        ? {
            AND: [queryWhere, { workspaceId }],
          }
        : {
            workspaceId,
          };

      const receipts = await this.receiptRepository.findAll({
        where,
        skip: prismaQuery.skip,
        take: prismaQuery.take,
        orderBy:
          (prismaQuery.orderBy as Prisma.ReceiptOrderByWithRelationInput) ?? {
            createdAt: 'desc',
          },
      });

      return Result.ok(
        receipts.map((receipt) => ({
          id: receipt.id,
          url: receipt.url,
          amount: Number(receipt.amount),
          place: receipt.place,
          date: receipt.date.toISOString(),
          categoryId: receipt.categoryId,
          workspaceId: receipt.workspaceId,
          userId: receipt.userId,
          createdAt: receipt.createdAt.toISOString(),
          updatedAt: receipt.updatedAt.toISOString(),
        })),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve workspace receipts', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve workspace receipts', ErrorType.Unexpected),
      );
    }
  }
}
