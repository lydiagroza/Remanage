import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { TraceService } from '../trace.service';

@Injectable()
export class TraceIdMiddleware implements NestMiddleware {
  constructor(
    private readonly traceContext: TraceContextService,
    private readonly traceService: TraceService,
  ) {}

  use(req: Request, res: Response, next: NextFunction) {
    // Get trace ID from request headers or generate a new one
    const traceId =
      (req.headers[HEADER_KEYS.TRACE_ID] as string) ||
      this.traceService.generateTraceId();

    // Set the trace ID in the context
    this.traceContext.setTraceId(traceId);

    // Add trace ID to response headers for client-side tracking
    res.setHeader(HEADER_KEYS.TRACE_ID, traceId);

    next();
  }
}
