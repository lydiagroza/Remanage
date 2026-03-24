import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import {
  Result,
  handleResult as originalHandleResult,
} from '../config/result-pattern.config';

export abstract class ControllerBase {
  constructor(public readonly traceContext: TraceContextService) {}
  protected handleResult<T>(result: Result<T>): T {
    const traceId = this.traceContext.getTraceId();
    return originalHandleResult(result, traceId);
  }
}
