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
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiHeader,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ManagerGuard } from 'src/common/guards/manager.guard';
import { MutationResponse } from 'src/common/types/response.type';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import { CreateCategoryRequest } from 'src/features/workspace/category/contracts';

export function CreateCategoryEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Create category',
      description:
        'Create a new category in the authenticated workspace. Accessible only by manager users.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiCreatedResponse({
      type: MutationResponse,
      description: 'Category created successfully',
    }),
    ApiBody({
      type: CreateCategoryRequest,
      description: 'Category payload',
    }),
    ApiBadRequestResponse({
      description: 'Missing or invalid workspace header or request payload',
    }),
    ApiUnauthorizedResponse({
      description: 'Missing or invalid JWT token',
    }),
    ApiForbiddenResponse({
      description: 'Workspace access is forbidden or manager role is required',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard, ManagerGuard),
    HttpCode(HttpStatus.CREATED),
  );
}
