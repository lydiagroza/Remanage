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
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ManagerGuard } from 'src/common/guards/manager.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import {
  GetReceiptsByWorkspaceRequest,
  ReceiptWorkspaceResponse,
} from 'src/features/workspace/receipt/contracts';

export function GetReceiptsByWorkspaceEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get workspace receipts',
      description:
        'Retrieve receipts from the authenticated workspace using filters, sorting, and pagination from request body. Manager role required.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiHeader({
      name: HEADER_KEYS.WORKSPACE_ID,
      required: true,
      description: 'Workspace ID associated with the authenticated user',
    }),
    ApiOkResponse({
      type: ReceiptWorkspaceResponse,
      isArray: true,
      description: 'Workspace receipts retrieved successfully',
    }),
    ApiBody({
      type: GetReceiptsByWorkspaceRequest,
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
      description: 'Manager access required',
    }),
    UseGuards(JwtAuthGuard, WorkspaceGuard, ManagerGuard),
    HttpCode(HttpStatus.OK),
  );
}
