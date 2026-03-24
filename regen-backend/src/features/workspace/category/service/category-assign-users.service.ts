import { Injectable, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { UserRepository } from 'src/features/management/user/user.repository';
import { AssignUsersToCategoryRequest } from 'src/features/workspace/category/contracts';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';
import { UserCategoryRepository } from 'src/features/workspace/user-category/user-category.repository';

@Injectable()
export class CategoryAssignUsersService {
  private readonly logger = new Logger(CategoryAssignUsersService.name);

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly userRepository: UserRepository,
    private readonly userCategoryRepository: UserCategoryRepository,
  ) {}

  async assignUsersToCategory(
    workspaceId: string,
    categoryId: string,
    dto: AssignUsersToCategoryRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const category = await this.categoryRepository.findFirst({
        id: categoryId,
        workspaceId,
        isDeleted: false,
      });

      if (!category) {
        return Result.fail(
          new AppError('Category not found in the current workspace', ErrorType.NotFound),
        );
      }

      const users = await this.userRepository.findAll({
        where: {
          id: {
            in: dto.userIds,
          },
          workspaceId,
          isDeleted: false,
        },
      });

      if (users.length !== dto.userIds.length) {
        return Result.fail(
          new AppError(
            'One or more users were not found in the current workspace',
            ErrorType.NotFound,
          ),
        );
      }

      const existingAssignments = await this.userCategoryRepository.findAll({
        where: {
          workspaceId,
          categoryId,
          userId: {
            in: dto.userIds,
          },
        },
      });

      const existingUserIdSet = new Set(
        existingAssignments.map((assignment) => assignment.userId),
      );
      const usersToAssign = dto.userIds.filter((userId) => !existingUserIdSet.has(userId));

      if (usersToAssign.length === 0) {
        return Result.ok({ message: 'Users assigned to category successfully' });
      }

      await this.userCategoryRepository.transaction(async (tx) => {
        for (const userId of usersToAssign) {
          await this.userCategoryRepository.create(
            {
              data: {
                userId,
                categoryId,
                workspaceId,
              },
            },
            tx,
          );
        }
      });

      return Result.ok({ message: 'Users assigned to category successfully' });
    } catch (error) {
      this.logger.error('Failed to assign users to category', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to assign users to category', ErrorType.Unexpected),
      );
    }
  }
}
