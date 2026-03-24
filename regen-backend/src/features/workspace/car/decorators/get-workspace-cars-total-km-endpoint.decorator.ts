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
  ApiNotFoundResponse,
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
  GetWorkspaceCarsTotalKmRequest,
  WorkspaceCarTotalKmResponse,
} from 'src/features/workspace/car/contracts';

export function GetWorkspaceCarsTotalKmEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspace cars total km',
      description:
        'Retrieve all active cars from the authenticated workspace with total kilometers in a date range for users assigned to a category.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiOkResponse({
      type: WorkspaceCarTotalKmResponse,
      isArray: true,
      description: 'Workspace cars with total kilometers retrieved successfully',
    }),
    ApiBody({
      type: GetWorkspaceCarsTotalKmRequest,
      description: 'Date range and category filter',
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid workspace header or request payload',
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid JWT token',
    }),
    ApiForbiddenResponse({
      description: 'Workspace access is forbidden or admin role is required',
    }),
    ApiNotFoundResponse({
      description: 'Category was not found in the authenticated workspace',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard, AdminGuard),
    HttpCode(HttpStatus.OK),
  );
}
