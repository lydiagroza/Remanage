import { Injectable, Logger } from '@nestjs/common';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { UserRepository } from 'src/features/management/user/user.repository';

@Injectable()
export class UserDeleteService {
  private readonly logger = new Logger(UserDeleteService.name);

  constructor(private readonly userRepository: UserRepository) {}

  async deleteUser(
    workspaceId: string,
    userId: string,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const user = await this.userRepository.findFirst({
        id: userId,
        workspaceId,
        isDeleted: false,
      });

      if (!user) {
        return Result.fail(
          new AppError('User not found in the current workspace', ErrorType.NotFound),
        );
      }

      await this.userRepository.update({
        where: {
          id: userId,
        },
        data: {
          isDeleted: true,
        },
      });

      return Result.ok({ message: 'User deleted successfully' });
    } catch (error) {
      this.logger.error('Failed to delete user', error);
      return Result.fail(
        new AppError('Failed to delete user', ErrorType.Unexpected),
      );
    }
  }
}
