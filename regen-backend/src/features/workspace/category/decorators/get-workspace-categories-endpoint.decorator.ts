import {
  HttpCode,
  HttpStatus,
  UseGuards,
  applyDecorators,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { AdminGuard } from 'src/common/guards/admin.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import {
  GetCategoriesResponse,
  GetWorkspaceCategoriesRequest,
} from 'src/features/workspace/category/contracts';

export function GetWorkspaceCategoriesEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspace categories',
      description:
        'Retrieve categories from the authenticated workspace with optional filters, sorting, and pagination. Admin role required.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiOkResponse({
      type: GetCategoriesResponse,
      isArray: true,
      description: 'Workspace categories retrieved successfully',
    }),
    ApiBody({
      type: GetWorkspaceCategoriesRequest,
      required: false,
      description: 'Optional query params payload for filtering and pagination',
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid workspace header',
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid JWT token',
    }),
    ApiForbiddenResponse({
      description: 'Admin access required',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard, AdminGuard),
    HttpCode(HttpStatus.OK),
  );
}
