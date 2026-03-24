import { Injectable, NestMiddleware } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { NextFunction, Request, Response } from 'express';
import { HEADER_KEYS } from 'src/common/constants/headers.constant';
import { TraceService } from './trace.service';

// Create a global AsyncLocalStorage instance for trace context
export const traceContext = new AsyncLocalStorage<{ traceId: string }>();

@Injectable()
export class TracingMiddleware implements NestMiddleware {
  constructor(private readonly traceService: TraceService) {}

  use(req: Request, res: Response, next: NextFunction) {
    // Generate a unique trace ID for this request
    const traceId = this.traceService.generateTraceId();

    // Store trace ID in the request for direct access
    (req as any).traceId = traceId;

    // Add trace ID to response headers for client-side tracking
    res.setHeader(HEADER_KEYS.TRACE_ID, traceId);

    // Run the rest of the request in the AsyncLocalStorage context
    traceContext.run({ traceId }, () => {
      next();
    });
  }
}
