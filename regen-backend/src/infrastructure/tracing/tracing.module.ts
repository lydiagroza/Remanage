import { Global, Module } from '@nestjs/common';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { HttpLoggerMiddleware } from './middleware/http-logger.middleware';
import { TraceIdMiddleware } from './middleware/trace-id.middleware';
import { TraceService } from './trace.service';
@Global()
@Module({
  providers: [
    TraceService,
    TraceContextService,
    TraceIdMiddleware,
    HttpLoggerMiddleware,
  ],
  exports: [
    TraceService,
    TraceContextService,
    TraceIdMiddleware,
    HttpLoggerMiddleware,
  ],
})
export class TracingModule {}
