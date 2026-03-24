import {
  HttpCode,
  HttpStatus,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { AdminGuard } from 'src/common/guards/admin.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import { MutationResponse } from 'src/common/types/response.type';

export function DeleteUserEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Delete user',
      description:
        'Soft delete a user from the authenticated workspace. Accessible only by admin users.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiParam({
      name: 'userId',
      required: true,
      description: 'User ID to delete',
    }),
    ApiOkResponse({
      type: MutationResponse,
      description: 'User deleted successfully',
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid workspace header',
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid JWT token',
    }),
    ApiForbiddenResponse({
      description: 'Workspace access is forbidden or admin role is required',
    }),
    ApiNotFoundResponse({
      description: 'User was not found in the authenticated workspace',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard, AdminGuard),
    HttpCode(HttpStatus.OK),
  );
}
