import { Injectable, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { ReceiptBlobFile } from 'src/features/workspace/receipt/contracts';
import { ReceiptRepository } from 'src/features/workspace/receipt/receipt.repository';
import { BlobService } from 'src/infrastructure/storage/blob.service';

@Injectable()
export class ReceiptBlobService {
  private readonly logger = new Logger(ReceiptBlobService.name);

  constructor(
    private readonly receiptRepository: ReceiptRepository,
    private readonly blobService: BlobService,
  ) {}

  async getReceiptBlob(
    workspaceId: string,
    receiptId: string,
  ): Promise<ErrorOr<ReceiptBlobFile>> {
    try {
      const receipt = await this.receiptRepository.findFirst({
        id: receiptId,
        workspaceId,
      });

      if (!receipt) {
        return Result.fail(
          new AppError('Receipt not found in the current workspace', ErrorType.NotFound),
        );
      }

      return this.blobService.downloadFileFromUrl(receipt.url);
    } catch (error) {
      this.logger.error('Failed to retrieve receipt blob', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve receipt blob', ErrorType.Unexpected),
      );
    }
  }
}
