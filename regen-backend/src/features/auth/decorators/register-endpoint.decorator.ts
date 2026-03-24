import { applyDecorators } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBody, ApiConsumes, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { LoginResponse } from 'src/features/auth/contracts';

export function RegisterEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'User Registration',
      description: 'Register a new user or update password for existing user',
    }),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required: true,
      schema: {
        type: 'object',
        required: ['email', 'password', 'firstName', 'lastName'],
        properties: {
          email: { type: 'string', example: 'john.doe@example.com' },
          password: { type: 'string', example: 'secret123' },
          firstName: { type: 'string', example: 'John' },
          lastName: { type: 'string', example: 'Doe' },
          workspaceId: { type: 'string', example: 'cm8exampleworkspaceid' },
          workspaceName: { type: 'string', example: 'Acme Workspace' },
          avatar: {
            type: 'string',
            format: 'binary',
            description: 'Optional avatar image (jpg, jpeg, png, webp)',
          },
        },
      },
    }),
    ApiResponse({
      status: 201,
      description: 'Registration successful',
      type: LoginResponse,
    }),
    ApiResponse({
      status: 400,
      description: 'Invalid input data',
    }),
  );
}
