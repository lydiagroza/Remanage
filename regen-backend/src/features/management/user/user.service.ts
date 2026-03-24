import { Injectable } from '@nestjs/common';
import { ErrorOr } from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import {
  GetUsersByWorkspaceRequest,
  UserWorkspaceResponse,
} from 'src/features/management/user/contracts';
import { UserDeleteService } from 'src/features/management/user/service/user-delete.service';
import { UserWorkspaceService } from 'src/features/management/user/service/user-workspace.service';

@Injectable()
export class UserService {
  constructor(
    private readonly userWorkspaceService: UserWorkspaceService,
    private readonly userDeleteService: UserDeleteService,
  ) {}

  async getWorkspaceUsers(
    workspaceId: string,
    queryParams: GetUsersByWorkspaceRequest,
  ): Promise<ErrorOr<UserWorkspaceResponse[]>> {
    return this.userWorkspaceService.getWorkspaceUsers(
      workspaceId,
      queryParams,
    );
  }

  async deleteUser(
    workspaceId: string,
    userId: string,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.userDeleteService.deleteUser(workspaceId, userId);
  }
}
