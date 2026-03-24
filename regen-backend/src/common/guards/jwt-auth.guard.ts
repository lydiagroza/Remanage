import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly traceContext: TraceContextService) {
    super();
  }

  canActivate(context: ExecutionContext) {
    return super.canActivate(context);
  }
  handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err || !user) {
      const traceId = this.traceContext.getTraceId();
      throw createException({
        errorType: ErrorType.Unauthorized,
        message:
          'Custom Unauthorized Message: Please provide a valid JWT token.',
        traceId,
      });
    }
    return user;
  }
}
