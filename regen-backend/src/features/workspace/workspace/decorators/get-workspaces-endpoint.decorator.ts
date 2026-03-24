import { HttpCode, HttpStatus, applyDecorators } from '@nestjs/common';
import { ApiOkResponse, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { WorkspacePublicResponse } from 'src/features/workspace/workspace/contracts';

export function GetWorkspacesEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspaces',
      description: 'Public endpoint that returns available workspaces.',
    }),
    ApiOkResponse({
      type: WorkspacePublicResponse,
      isArray: true,
      description: 'Workspaces retrieved successfully',
    }),
    HttpCode(HttpStatus.OK),
  );
}
