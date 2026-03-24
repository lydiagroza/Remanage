import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import { UserRepository } from 'src/features/management/user/user.repository';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

@Injectable()
export class WorkspaceGuard implements CanActivate {
  constructor(
    private readonly traceContext: TraceContextService,
    private readonly userRepository: UserRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<AuthenticatedRequestWithWorkspace>();
    const traceId = this.traceContext.getTraceId();
    const workspaceId = this.getWorkspaceIdFromHeader(request);

    if (!workspaceId) {
      throw createException({
        errorType: ErrorType.BadRequest,
        message: `Missing required header: ${HEADER_KEYS.WORKSPACE_ID}`,
        traceId,
      });
    }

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

    if (user.workspaceId !== workspaceId) {
      throw createException({
        errorType: ErrorType.Forbidden,
        message: 'Access denied for the provided workspace.',
        traceId,
      });
    }

    request.workspaceId = workspaceId;
    return true;
  }

  private getWorkspaceIdFromHeader(
    request: AuthenticatedRequestWithWorkspace,
  ): string | null {
    const headerValue = request.headers[HEADER_KEYS.WORKSPACE_ID];
    if (typeof headerValue === 'string') {
      const normalized = headerValue.trim();
      return normalized.length > 0 ? normalized : null;
    }

    if (Array.isArray(headerValue) && headerValue[0]) {
      const normalized = headerValue[0].trim();
      return normalized.length > 0 ? normalized : null;
    }

    return null;
  }
}
