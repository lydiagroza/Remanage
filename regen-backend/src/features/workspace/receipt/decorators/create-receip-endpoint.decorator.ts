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
  ApiConsumes,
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

export function AddRecipeEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Create recipe',
      description:
        'Create a new receipt in the authenticated workspace. Accessible by authenticated users.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiCreatedResponse({
      type: MutationResponse,
      description: 'Recipe created successfully',
    }),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required: true,
      schema: {
        type: 'object',
        required: ['file', 'amount', 'place', 'date', 'categoryId'],
        properties: {
          file: {
            type: 'string',
            format: 'binary',
            description: 'Recipe file to upload',
          },
          amount: {
            type: 'number',
            example: 123.45,
          },
          place: {
            type: 'string',
            example: 'Supermarket',
          },
          date: {
            type: 'string',
            format: 'date-time',
            example: '2026-03-19T10:30:00.000Z',
          },
          categoryId: {
            type: 'string',
            example: 'cm8examplecategoryid',
          },
        },
      },
      description: 'Recipe payload with file',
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
