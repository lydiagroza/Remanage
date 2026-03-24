import { Body, Controller, Delete, Param, Post, Req } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ControllerBase } from 'src/common/base/controller-base';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import { GetUsersByWorkspaceRequest } from 'src/features/management/user/contracts';
import {
  DeleteUserEndpoint,
  GetUsersByWorkspaceEndpoint,
} from 'src/features/management/user/decorators';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { UserService } from './user.service';

@ApiTags('User')
@Controller('user')
export class UserController extends ControllerBase {
  constructor(
    private readonly userService: UserService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Post('workspace')
  @GetUsersByWorkspaceEndpoint()
  async getWorkspaceUsers(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetUsersByWorkspaceRequest,
  ) {
    const result = await this.userService.getWorkspaceUsers(
      req.workspaceId!,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Delete(':userId')
  @DeleteUserEndpoint()
  async deleteUser(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('userId') userId: string,
  ) {
    const result = await this.userService.deleteUser(req.workspaceId!, userId);
    return this.handleResult(result);
  }
}
