import { Injectable, Logger } from '@nestjs/common';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { CurrentWorkspaceResponse } from 'src/features/auth/contracts';
import { WorkspaceRepository } from 'src/features/workspace/workspace/workspace.repository';

@Injectable()
export class AuthCurrentWorkspaceService {
  private readonly logger = new Logger(AuthCurrentWorkspaceService.name);

  constructor(private readonly workspaceRepository: WorkspaceRepository) {}

  async currentWorkspace(
    workspaceId: string,
  ): Promise<ErrorOr<CurrentWorkspaceResponse>> {
    try {
      const workspace = await this.workspaceRepository.findFirst({
        id: workspaceId,
      });

      if (!workspace) {
        return Result.fail(
          new AppError('Workspace not found', ErrorType.NotFound),
        );
      }

      return Result.ok({
        id: workspace.id,
        name: workspace.name,
        createdAt: workspace.createdAt.toISOString(),
        updatedAt: workspace.updatedAt.toISOString(),
      });
    } catch (error) {
      this.logger.error('Failed to retrieve current workspace', error);
      return Result.fail(
        new AppError(
          'Failed to retrieve current workspace',
          ErrorType.Unexpected,
        ),
      );
    }
  }
}
