import { Injectable, Logger } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { CreateRecipeRequest } from 'src/features/workspace/receipt/contracts';
import { ReceiptRepository } from 'src/features/workspace/receipt/receipt.repository';
import { UserCategoryRepository } from 'src/features/workspace/user-category/user-category.repository';
import { BlobService } from 'src/infrastructure/storage/blob.service';
import { ZodError } from 'zod';

dayjs.extend(utc);

@Injectable()
export class ReceiptCreateService {
  private readonly logger = new Logger(ReceiptCreateService.name);

  constructor(
    private readonly receiptRepository: ReceiptRepository,
    private readonly blobService: BlobService,
    private readonly userCategoryRepository: UserCategoryRepository,
  ) {}

  async addRecipe(
    workspaceId: string,
    userId: string,
    dto: CreateRecipeRequest,
    file: Express.Multer.File,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const isAssignedToCategory = await this.userCategoryRepository.findFirst({
        userId,
        workspaceId,
        categoryId: dto.categoryId,
      });

      if (!isAssignedToCategory) {
        return Result.fail(
          new AppError(
            'You are not assigned to this category in this workspace',
            ErrorType.Forbidden,
          ),
        );
      }

      const uploadResult = await this.blobService.uploadReceiptFile(file);
      if (!uploadResult.isSuccess) {
        this.logger.error('Failed to upload receipt file');
        return Result.fail(
          uploadResult.error ??
            new AppError('Failed to upload receipt file', ErrorType.Unexpected),
        );
      }
      const fileUrl = uploadResult.value!;

      await this.receiptRepository.create({
        data: {
          url: fileUrl,
          amount: dto.amount,
          place: dto.place,
          date: dayjs.utc(dto.date).toDate(),
          categoryId: dto.categoryId,
          workspaceId,
          userId,
        },
      });

      return Result.ok({ message: 'Recipe added successfully' });
    } catch (error) {
      this.logger.error('Failed to add recipe', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to add recipe', ErrorType.Unexpected),
      );
    }
  }
}
