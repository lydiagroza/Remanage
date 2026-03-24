import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import { NextFunction, Request, Response } from 'express';
import { ENV } from 'src/common/config/env.config';
import { TraceContextService } from '../trace-context.service';

dayjs.extend(utc);

interface RequestLogData {
  method: string;
  path: string;
  query?: Record<string, any>;
  headers?: Record<string, string>;
  body?: any;
  ip?: string;
  userAgent?: string;
  userId?: string;
  timestamp: string;
}

interface ResponseLogData {
  statusCode: number;
  responseTime: number;
  contentLength?: number;
  timestamp: string;
}

interface HttpLogData {
  traceId: string;
  request: RequestLogData;
  response: ResponseLogData;
}

@Injectable()
export class HttpLoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger(HttpLoggerMiddleware.name);

  constructor(private readonly traceContext: TraceContextService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = dayjs();
    const traceId = this.traceContext.getTraceId();

    // Capture request data
    const requestData: RequestLogData = {
      method: req.method,
      path: req.path,
      query:
        req.query && Object.keys(req.query).length > 0 ? req.query : undefined,
      headers: this.sanitizeHeaders(req.headers as Record<string, string>),
      body: this.sanitizeBody(req.body),
      ip: this.getClientIp(req),
      userAgent: req.get('user-agent'),
      userId: (req as any).user?.userId,
      timestamp: dayjs.utc().toISOString(),
    };

    // Capture response data when response finishes
    res.on('finish', () => {
      const responseTime = dayjs().diff(startTime, 'millisecond');
      const contentLength = res.get('content-length');

      const responseData: ResponseLogData = {
        statusCode: res.statusCode,
        responseTime,
        contentLength: contentLength
          ? Number.parseInt(contentLength, 10)
          : undefined,
        timestamp: dayjs.utc().toISOString(),
      };

      const logData: HttpLogData = {
        traceId,
        request: requestData,
        response: responseData,
      };

      // Log based on status code
      if (res.statusCode >= 500) {
        this.logger.error(
          `${req.method} ${req.path} ${res.statusCode} - ${responseTime}ms ${JSON.stringify(logData)}`,
        );
      } else if (res.statusCode >= 400) {
        this.logger.error(
          `${req.method} ${req.path} ${res.statusCode} - ${responseTime}ms ${JSON.stringify(logData)}`,
        );
      } else {
        // Only log successful requests in verbose mode or if enabled
        if (ENV.ENV === 'development' || this.shouldLogRequest(req.path)) {
          this.logger.log(
            `${req.method} ${req.path} ${res.statusCode} - ${responseTime}ms ${JSON.stringify(logData)}`,
          );
        }
      }
    });

    next();
  }

  private sanitizeHeaders(
    headers: Record<string, string>,
  ): Record<string, string> {
    const sanitized = { ...headers };
    // Remove sensitive headers
    delete sanitized.authorization;
    delete sanitized.cookie;
    delete sanitized['x-api-key'];
    return sanitized;
  }

  private sanitizeBody(body: any): any {
    if (!body) return undefined;

    // Don't log file uploads
    if (body instanceof Buffer) {
      return '[Buffer]';
    }

    // Create a copy to avoid mutating original
    const sanitized = JSON.parse(JSON.stringify(body));

    // Remove sensitive fields
    const sensitiveFields = [
      'password',
      'passwordHash',
      'token',
      'accessToken',
      'refreshToken',
      'secret',
      'apiKey',
      'creditCard',
      'cvv',
      'ssn',
    ];

    const removeSensitiveFields = (obj: any): any => {
      if (typeof obj !== 'object' || obj === null) {
        return obj;
      }

      if (Array.isArray(obj)) {
        return obj.map(removeSensitiveFields);
      }

      const cleaned: any = {};
      for (const [key, value] of Object.entries(obj)) {
        const lowerKey = key.toLowerCase();
        if (sensitiveFields.some((field) => lowerKey.includes(field))) {
          cleaned[key] = '[REDACTED]';
        } else if (typeof value === 'object' && value !== null) {
          cleaned[key] = removeSensitiveFields(value);
        } else {
          cleaned[key] = value;
        }
      }
      return cleaned;
    };

    return removeSensitiveFields(sanitized);
  }

  private getClientIp(req: Request): string {
    return (
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      (req.headers['x-real-ip'] as string) ||
      req.socket.remoteAddress ||
      'unknown'
    );
  }

  private shouldLogRequest(path: string): boolean {
    // Skip logging for health checks and static files
    const skipPaths = ['/health', '/health/live', '/health/ready', '/static'];
    return !skipPaths.some((skipPath) => path.startsWith(skipPath));
  }
}
