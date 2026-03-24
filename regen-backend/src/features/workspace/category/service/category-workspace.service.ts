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
  CategoryWhereSchema,
  GetCategoryByIdResponse,
  GetCategoriesResponse,
  GetWorkspaceCategoriesRequest,
  GetMyCategoriesRequest,
} from 'src/features/workspace/category/contracts';
import { QueryBuilderService } from 'src/infrastructure/query-builder/query-builder.service';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';

@Injectable()
export class CategoryWorkspaceService {
  private readonly logger = new Logger(CategoryWorkspaceService.name);

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly queryBuilderService: QueryBuilderService,
  ) {
    this.queryBuilderService.registerResource('category', {
      fields: zodToRegisterResource(CategoryWhereSchema),
    });
  }

  async getMyCategories(
    workspaceId: string,
    userId: string,
    queryParams: GetMyCategoriesRequest,
  ): Promise<ErrorOr<GetCategoriesResponse[]>> {
    try {
      const { searchValue, ...queryBuilderParams } = queryParams;
      const prismaQuery = this.queryBuilderService.query(
        'category',
        queryBuilderParams,
      );
      const queryWhere = prismaQuery.where as Prisma.CategoryWhereInput | undefined;
      const whereFilters: Prisma.CategoryWhereInput[] = [];

      if (queryWhere) {
        whereFilters.push(queryWhere);
      }

      if (searchValue) {
        whereFilters.push({
          name: {
            contains: searchValue,
            mode: 'insensitive',
          },
        });
      }

      whereFilters.push({
        workspaceId,
        isDeleted: false,
        userCategories: {
          some: {
            userId,
            workspaceId,
          },
        },
      });

      const where: Prisma.CategoryWhereInput =
        whereFilters.length === 1 ? whereFilters[0] : { AND: whereFilters };

      const categories =
        await this.categoryRepository.findAllWithAssignedUsersPreview({
          where,
          skip: prismaQuery.skip,
          take: prismaQuery.take,
          orderBy:
            (prismaQuery.orderBy as Prisma.CategoryOrderByWithRelationInput) ?? {
              createdAt: 'desc',
            },
        });

      return Result.ok(this.mapCategoriesResponse(categories));
    } catch (error) {
      this.logger.error('Failed to retrieve my categories', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve my categories', ErrorType.Unexpected),
      );
    }
  }

  async getWorkspaceCategories(
    workspaceId: string,
    queryParams: GetWorkspaceCategoriesRequest,
  ): Promise<ErrorOr<GetCategoriesResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('category', queryParams);
      const queryWhere = prismaQuery.where as Prisma.CategoryWhereInput | undefined;
      const where: Prisma.CategoryWhereInput = queryWhere
        ? {
            AND: [
              queryWhere,
              {
                workspaceId,
                isDeleted: false,
              },
            ],
          }
        : {
            workspaceId,
            isDeleted: false,
          };

      const categories =
        await this.categoryRepository.findAllWithAssignedUsersPreview({
          where,
          skip: prismaQuery.skip,
          take: prismaQuery.take,
          orderBy:
            (prismaQuery.orderBy as Prisma.CategoryOrderByWithRelationInput) ?? {
              createdAt: 'desc',
            },
        });

      return Result.ok(this.mapCategoriesResponse(categories));
    } catch (error) {
      this.logger.error('Failed to retrieve workspace categories', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve workspace categories', ErrorType.Unexpected),
      );
    }
  }

  async getCategoryById(
    workspaceId: string,
    categoryId: string,
  ): Promise<ErrorOr<GetCategoryByIdResponse>> {
    try {
      const categories = await this.categoryRepository.findAllWithAssignedUsersPreview({
        where: {
          id: categoryId,
          workspaceId,
          isDeleted: false,
        },
        take: 1,
      });

      const category = categories[0];

      if (!category) {
        return Result.fail(
          new AppError('Category not found in the current workspace', ErrorType.NotFound),
        );
      }

      return Result.ok(this.mapCategoriesResponse([category])[0]);
    } catch (error) {
      this.logger.error('Failed to retrieve category by id', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve category by id', ErrorType.Unexpected),
      );
    }
  }

  private mapCategoriesResponse(
    categories: Awaited<
      ReturnType<CategoryRepository['findAllWithAssignedUsersPreview']>
    >,
  ): GetCategoriesResponse[] {
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      workspaceId: category.workspaceId,
      assignedUsers: category.userCategories.map((userCategory) => ({
        id: userCategory.user.id,
        firstName: userCategory.user.firstName,
        lastName: userCategory.user.lastName,
        avatar: userCategory.user.avatar,
      })),
      assignedUsersCount: category._count.userCategories,
      createdAt: category.createdAt.toISOString(),
      updatedAt: category.updatedAt.toISOString(),
    }));
  }
}
