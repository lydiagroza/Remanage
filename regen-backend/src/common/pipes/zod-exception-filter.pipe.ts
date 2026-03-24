// src/common/filters/zod-exception.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';
import { ZodError } from 'zod';
import {
  ErrorType,
  formatErrorMessage,
} from 'src/common/config/result-pattern.config';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { fromZodError } from 'zod-validation-error';

@Catch(ZodValidationException)
export class ZodExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ZodExceptionFilter.name);

  constructor(private readonly traceContext: TraceContextService) {}

  catch(exception: ZodValidationException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const zodError = exception.getZodError() as ZodError;

    const traceId = this.traceContext.getTraceId();
    const requestPath = request.path || request.url;

    // Use fromZodError to get readable error messages
    const readableError = fromZodError(zodError);
    this.logger.error(
      `[ZodExceptionFilter] Entered catch method: ${readableError.message} | Path: ${requestPath}`,
    );

    // Format individual errors for detailed response

    const result = formatErrorMessage(
      readableError.message,
      ErrorType.BadRequest,
      status,
      traceId,
    );

    this.logger.error(
      `[ZodExceptionFilter] Returning Zod validation error response: ${readableError.message} | Path: ${requestPath}`,
    );

    response.status(status).json(result);
  }
}
