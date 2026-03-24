import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

@Injectable() // Default scope - singleton
export class TraceContextService {
  private readonly asyncLocalStorage = new AsyncLocalStorage<{
    traceId: string;
  }>();

  setTraceId(traceId: string): void {
    this.asyncLocalStorage.enterWith({ traceId });
  }

  getTraceId(): string {
    return this.asyncLocalStorage.getStore()?.traceId || 'no-trace';
  }
}
