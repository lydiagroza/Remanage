import { applyDecorators, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { CurrentUserResponse } from 'src/features/auth/contracts';

export function CurrentUserEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'Get current authenticated user',
      description:
        'Retrieve detailed profile information for the currently authenticated user including personal details, profile type, and associated salon information.',
    }),
    ApiBearerAuth('JWT-auth'),
    ApiOkResponse({
      type: CurrentUserResponse,
      description: 'Current user profile information retrieved successfully',
      schema: {
        example: {
          id: 'usr_1234567890abcdef',
          firstName: 'John',
          lastName: 'Doe',
          phoneNumber: '+40712345678',
          email: 'john.doe@example.com',
          avatar: 'https://example.com/user-avatar.jpg',
          type: 'CUSTOMER',
          employeeDetails: null,
          customerId: 'cst_1234567890abcdef',
          profileId: 'prf_1234567890abcdef',
          phoneVerified: true,
          emailVerified: false,
          createdAt: '2025-01-15T10:30:00.000Z',
          updatedAt: '2025-08-18T14:22:00.000Z',
        },
      },
    }),
    UseGuards(JwtAuthGuard),
  );
}
