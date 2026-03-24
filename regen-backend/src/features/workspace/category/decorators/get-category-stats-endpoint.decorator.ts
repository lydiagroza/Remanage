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
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import {
  CategoryStatsResponse,
  GetCategoryStatsRequest,
} from 'src/features/workspace/category/contracts';

export function GetCategoryStatsEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get category stats',
      description:
        'Retrieve receipt and route statistics for a category in a given date range.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiParam({
      name: 'categoryId',
      required: true,
      description: 'Category ID to compute stats for',
    }),
    ApiOkResponse({
      type: CategoryStatsResponse,
      description: 'Category stats retrieved successfully',
    }),
    ApiBody({
      type: GetCategoryStatsRequest,
      description: 'Date range for the category stats',
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid workspace header or request payload',
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid JWT token',
    }),
    ApiForbiddenResponse({
      description: 'Workspace access is forbidden',
    }),
    ApiNotFoundResponse({
      description: 'Category was not found in the authenticated workspace',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    HttpCode(HttpStatus.OK),
  );
}
