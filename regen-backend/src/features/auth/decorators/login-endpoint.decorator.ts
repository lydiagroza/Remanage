import { applyDecorators } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ApiBody, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { LoginRequest, LoginResponse } from '../contracts';

export function LoginEndpoint() {
  return applyDecorators(
    Throttle(THROTTLE_CONFIG),
    ApiOperation({
      summary: 'User Login',
      description: 'Authenticate user with email and password',
    }),
    ApiBody({ type: LoginRequest }),
    ApiResponse({
      status: 200,
      description: 'Login successful',
      type: LoginResponse,
    }),
    ApiResponse({
      status: 400,
      description: 'Invalid credentials',
    }),
  );
}
