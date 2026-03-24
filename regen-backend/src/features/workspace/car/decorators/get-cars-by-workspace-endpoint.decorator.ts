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
  CarWorkspaceResponse,
  GetCarsByWorkspaceRequest,
} from 'src/features/workspace/car/contracts';

export function GetCarsByWorkspaceEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspace cars',
      description:
        'Retrieve active cars from the authenticated workspace using filters, sorting, pagination, and optional searchValue (name or plate number) from request body.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiOkResponse({
      type: CarWorkspaceResponse,
      isArray: true,
      description: 'Workspace cars retrieved successfully',
    }),
    ApiBody({
      type: GetCarsByWorkspaceRequest,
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
    UseGuards(JwtAuthGuard, WorkspaceGuard, AdminGuard),
    HttpCode(HttpStatus.OK),
  );
}
