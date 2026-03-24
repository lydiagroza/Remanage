import { Injectable, Logger } from '@nestjs/common';
import { scryptSync, timingSafeEqual } from 'crypto';
import { sign } from 'jsonwebtoken';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { ENV } from 'src/common/config/env.config';
import { formatEmail } from 'src/common/utils/formatEmail.util';
import { LoginRequest, LoginResponse } from 'src/features/auth/contracts';
import { UserRepository } from 'src/features/management/user/user.repository';

@Injectable()
export class AuthLoginService {
  private readonly logger = new Logger(AuthLoginService.name);

  constructor(private readonly userRepository: UserRepository) {}

  async login(dto: LoginRequest): Promise<ErrorOr<LoginResponse>> {
    try {
      const email = formatEmail(dto.email);
      const user = await this.userRepository.findFirst({
        email,
        isDeleted: false,
      });

      if (!user || !this.verifyPassword(dto.password, user.password)) {
        return Result.fail(
          new AppError('Invalid email or password', ErrorType.BadRequest),
        );
      }

      const jwt = this.generateJwt(user.id, user.email);
      return Result.ok({ jwt });
    } catch (error) {
      this.logger.error('Login failed', error);
      return Result.fail(new AppError('Login failed', ErrorType.Unexpected));
    }
  }

  private verifyPassword(rawPassword: string, storedPassword: string): boolean {
    const [salt, key] = storedPassword.split(':');
    if (!salt || !key) {
      return false;
    }

    const hashedBuffer = scryptSync(rawPassword, salt, 64);
    const keyBuffer = Buffer.from(key, 'hex');
    if (hashedBuffer.length !== keyBuffer.length) {
      return false;
    }

    return timingSafeEqual(hashedBuffer, keyBuffer);
  }

  private generateJwt(userId: string, email: string): string {
    return sign({ userId, email: formatEmail(email) }, ENV.JWT_SECRET, {
      expiresIn: '7d',
    });
  }
}
