import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

@Injectable()
export class TraceService {
  generateTraceId(): string {
    return randomUUID();
  }

  getTraceIdFromRequest(request: any): string | undefined {
    return request.traceId as string;
  }
}
