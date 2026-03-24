import { Injectable } from '@nestjs/common';
import { ErrorOr } from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import {
  AssignUsersToCategoryRequest,
  GetCategoryByIdResponse,
  CategoryStatsResponse,
  CreateCategoryRequest,
  GetCategoryStatsRequest,
  GetCategoriesResponse,
  GetWorkspaceCategoriesRequest,
  GetMyCategoriesRequest,
} from 'src/features/workspace/category/contracts';
import { CategoryAssignUsersService } from 'src/features/workspace/category/service/category-assign-users.service';
import { CategoryCreateService } from 'src/features/workspace/category/service/category-create.service';
import { CategoryStatsService } from 'src/features/workspace/category/service/category-stats.service';
import { CategoryWorkspaceService } from 'src/features/workspace/category/service/category-workspace.service';

@Injectable()
export class CategoryService {
  constructor(
    private readonly categoryWorkspaceService: CategoryWorkspaceService,
    private readonly categoryCreateService: CategoryCreateService,
    private readonly categoryAssignUsersService: CategoryAssignUsersService,
    private readonly categoryStatsService: CategoryStatsService,
  ) {}

  async getMyCategories(
    workspaceId: string,
    userId: string,
    queryParams: GetMyCategoriesRequest,
  ): Promise<ErrorOr<GetCategoriesResponse[]>> {
    return this.categoryWorkspaceService.getMyCategories(
      workspaceId,
      userId,
      queryParams,
    );
  }

  async createCategory(
    workspaceId: string,
    userId: string,
    dto: CreateCategoryRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.categoryCreateService.createCategory(workspaceId, userId, dto);
  }

  async getWorkspaceCategories(
    workspaceId: string,
    queryParams: GetWorkspaceCategoriesRequest,
  ): Promise<ErrorOr<GetCategoriesResponse[]>> {
    return this.categoryWorkspaceService.getWorkspaceCategories(
      workspaceId,
      queryParams,
    );
  }

  async assignUsersToCategory(
    workspaceId: string,
    categoryId: string,
    dto: AssignUsersToCategoryRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.categoryAssignUsersService.assignUsersToCategory(
      workspaceId,
      categoryId,
      dto,
    );
  }

  async getCategoryStats(
    workspaceId: string,
    categoryId: string,
    dto: GetCategoryStatsRequest,
  ): Promise<ErrorOr<CategoryStatsResponse>> {
    return this.categoryStatsService.getCategoryStats(workspaceId, categoryId, dto);
  }

  async getCategoryById(
    workspaceId: string,
    categoryId: string,
  ): Promise<ErrorOr<GetCategoryByIdResponse>> {
    return this.categoryWorkspaceService.getCategoryById(workspaceId, categoryId);
  }
}
