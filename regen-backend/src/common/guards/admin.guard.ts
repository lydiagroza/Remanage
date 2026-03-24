import { UserRole } from '.prisma/client';
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { AuthenticatedRequest } from 'src/common/types/request.type';
import { UserRepository } from 'src/features/management/user/user.repository';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly traceContext: TraceContextService,
    private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const traceId = this.traceContext.getTraceId();
    const userId = request.user?.userId;

    if (!userId) {
      throw createException({
        errorType: ErrorType.Unauthorized,
        message: 'Missing authenticated user context.',
        traceId,
      });
    }

    const user = await this.userRepository.findFirst({
      id: userId,
      isDeleted: false,
    });

    if (!user) {
      throw createException({
        errorType: ErrorType.Unauthorized,
        message: 'Authenticated user not found.',
        traceId,
      });
    }

    if (user.role !== UserRole.ADMIN) {
      throw createException({
        errorType: ErrorType.Forbidden,
        message: 'Admin access required.',
        traceId,
      });
    }

    return true;
  }
}
