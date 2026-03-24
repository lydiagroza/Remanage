import {
  HttpCode,
  HttpStatus,
  applyDecorators,
  UseGuards,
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
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import {
  GetCategoriesResponse,
  GetMyCategoriesRequest,
} from 'src/features/workspace/category/contracts';

export function GetMyCategoriesEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get my categories',
      description:
        'Retrieve categories assigned to the authenticated user in the current workspace with optional filters, sorting, and pagination.',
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
      description: 'Assigned categories retrieved successfully',
    }),
    ApiBody({
      type: GetMyCategoriesRequest,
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
      description: 'Workspace access is forbidden',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    HttpCode(HttpStatus.OK),
  );
}
