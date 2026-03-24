import { Injectable, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { CreateCategoryRequest } from 'src/features/workspace/category/contracts';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';
import { UserCategoryRepository } from 'src/features/workspace/user-category/user-category.repository';

@Injectable()
export class CategoryCreateService {
  private readonly logger = new Logger(CategoryCreateService.name);

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly userCategoryRepository: UserCategoryRepository,
  ) {}

  async createCategory(
    workspaceId: string,
    userId: string,
    dto: CreateCategoryRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const category = await this.categoryRepository.create({
        data: {
          name: dto.name,
          workspaceId,
        },
      });

      await this.userCategoryRepository.create({
        data: {
          userId,
          categoryId: category.id,
          workspaceId,
        },
      });

      return Result.ok({ message: 'Category created successfully' });
    } catch (error) {
      this.logger.error('Failed to create category', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to create category', ErrorType.Unexpected),
      );
    }
  }
}
