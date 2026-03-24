import { HttpCode, HttpStatus, applyDecorators } from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { WorkspacePublicResponse } from 'src/features/workspace/workspace/contracts';

export function GetWorkspaceByIdEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspace by id',
      description: 'Public endpoint that returns a single workspace by id.',
    }),
    ApiParam({
      name: 'workspaceId',
      required: true,
      description: 'Workspace ID',
    }),
    ApiOkResponse({
      type: WorkspacePublicResponse,
      description: 'Workspace retrieved successfully',
    }),
    ApiNotFoundResponse({
      description: 'Workspace not found',
    }),
    HttpCode(HttpStatus.OK),
  );
}
