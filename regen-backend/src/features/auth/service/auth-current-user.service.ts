import { Injectable, Logger } from '@nestjs/common';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { CurrentUserResponse } from 'src/features/auth/contracts';
import { UserRepository } from 'src/features/management/user/user.repository';

@Injectable()
export class AuthCurrentUserService {
  private readonly logger = new Logger(AuthCurrentUserService.name);

  constructor(private readonly userRepository: UserRepository) {}

  async currentUser(userId: string): Promise<ErrorOr<CurrentUserResponse>> {
    try {
      const user = await this.userRepository.findFirst({
        id: userId,
        isDeleted: false,
      });

      if (!user) {
        return Result.fail(new AppError('User not found', ErrorType.NotFound));
      }

      return Result.ok({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        workspaceId: user.workspaceId,
        email: user.email,
        avatar: user.avatar,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      });
    } catch (error) {
      this.logger.error('Failed to retrieve current user', error);
      return Result.fail(
        new AppError('Failed to retrieve current user', ErrorType.Unexpected),
      );
    }
  }
}
