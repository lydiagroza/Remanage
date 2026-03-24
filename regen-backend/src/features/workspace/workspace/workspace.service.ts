import { Injectable } from '@nestjs/common';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { WorkspacePublicResponse } from 'src/features/workspace/workspace/contracts';
import { WorkspaceRepository } from './workspace.repository';

@Injectable()
export class WorkspaceService {
  constructor(private readonly workspaceRepository: WorkspaceRepository) {}

  async getWorkspaces(): Promise<ErrorOr<WorkspacePublicResponse[]>> {
    try {
      const workspaces = await this.workspaceRepository.findAll();
      return Result.ok(
        workspaces.map((workspace) => ({
          id: workspace.id,
          name: workspace.name,
        })),
      );
    } catch {
      return Result.fail(
        new AppError('Failed to retrieve workspaces', ErrorType.Unexpected),
      );
    }
  }

  async getWorkspaceById(
    workspaceId: string,
  ): Promise<ErrorOr<WorkspacePublicResponse>> {
    try {
      const workspace = await this.workspaceRepository.findFirst({ id: workspaceId });

      if (!workspace) {
        return Result.fail(new AppError('Workspace not found', ErrorType.NotFound));
      }

      return Result.ok({
        id: workspace.id,
        name: workspace.name,
      });
    } catch {
      return Result.fail(
        new AppError('Failed to retrieve workspace', ErrorType.Unexpected),
      );
    }
  }
}
