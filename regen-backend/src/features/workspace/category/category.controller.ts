import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ControllerBase } from 'src/common/base/controller-base';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import {
  AssignUsersToCategoryRequest,
  GetCategoryStatsRequest,
  CreateCategoryRequest,
  GetWorkspaceCategoriesRequest,
  GetMyCategoriesRequest,
} from 'src/features/workspace/category/contracts';
import {
  AssignUsersToCategoryEndpoint,
  GetCategoryStatsEndpoint,
  CreateCategoryEndpoint,
  GetCategoryByIdEndpoint,
  GetWorkspaceCategoriesEndpoint,
  GetMyCategoriesEndpoint,
} from 'src/features/workspace/category/decorators';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { CategoryService } from './category.service';

@Controller('category')
export class CategoryController extends ControllerBase {
  constructor(
    private readonly categoryService: CategoryService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Post('my-categories')
  @GetMyCategoriesEndpoint()
  async getMyCategories(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetMyCategoriesRequest,
  ) {
    const result = await this.categoryService.getMyCategories(
      req.workspaceId!,
      req.user.userId,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Post('workspace')
  @GetWorkspaceCategoriesEndpoint()
  async getWorkspaceCategories(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetWorkspaceCategoriesRequest,
  ) {
    const result = await this.categoryService.getWorkspaceCategories(
      req.workspaceId!,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Post(':categoryId/assign-users')
  @AssignUsersToCategoryEndpoint()
  async assignUsersToCategory(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('categoryId') categoryId: string,
    @Body() dto: AssignUsersToCategoryRequest,
  ) {
    const result = await this.categoryService.assignUsersToCategory(
      req.workspaceId!,
      categoryId,
      dto,
    );
    return this.handleResult(result);
  }

  @Post(':categoryId/stats')
  @GetCategoryStatsEndpoint()
  async getCategoryStats(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('categoryId') categoryId: string,
    @Body() dto: GetCategoryStatsRequest,
  ) {
    const result = await this.categoryService.getCategoryStats(
      req.workspaceId!,
      categoryId,
      dto,
    );
    return this.handleResult(result);
  }

  @Get(':categoryId')
  @GetCategoryByIdEndpoint()
  async getCategoryById(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('categoryId') categoryId: string,
  ) {
    const result = await this.categoryService.getCategoryById(
      req.workspaceId!,
      categoryId,
    );
    return this.handleResult(result);
  }

  @Post('create')
  @CreateCategoryEndpoint()
  async createCategory(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() dto: CreateCategoryRequest,
  ) {
    const result = await this.categoryService.createCategory(
      req.workspaceId!,
      req.user.userId,
      dto,
    );
    return this.handleResult(result);
  }
}
