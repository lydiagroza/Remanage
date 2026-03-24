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
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import { MutationResponse } from 'src/common/types/response.type';
import { CreateRouteRequest } from 'src/features/route/route/contracts';

export function CreateRouteEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Create route',
      description:
        'Create a new route in the authenticated workspace. The user is inferred from the JWT token.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiCreatedResponse({
      type: MutationResponse,
      description: 'Route created successfully',
    }),
    ApiBody({
      type: CreateRouteRequest,
      description: 'Route payload',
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
    UseGuards(JwtAuthGuard, WorkspaceGuard),
    HttpCode(HttpStatus.CREATED),
  );
}
