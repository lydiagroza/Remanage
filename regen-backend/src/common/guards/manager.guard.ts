import { UserRole } from '.prisma/client';
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import { UserRepository } from 'src/features/management/user/user.repository';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

@Injectable()
export class ManagerGuard implements CanActivate {
  constructor(
    private readonly traceContext: TraceContextService,
    private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestWithWorkspace>();
    const traceId = this.traceContext.getTraceId();
    const userId = request.user?.userId;
    const workspaceId = request.workspaceId;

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
        message: 'Manager access required.',
        traceId,
      });
    }

    if (!workspaceId || user.workspaceId !== workspaceId) {
      throw createException({
        errorType: ErrorType.Forbidden,
        message: 'Manager access required in the current workspace.',
        traceId,
      });
    }

    return true;
  }
}
