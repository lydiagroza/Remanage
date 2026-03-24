import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  GatewayTimeoutException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

export class Result<T = void> {
  private constructor(
    public readonly isSuccess: boolean,
    public readonly value?: T,
    public readonly error?: AppError,
  ) {}

  public static ok<T>(value?: T): Result<T> {
    return new Result<T>(true, value);
  }

  public static fail<T = void>(error: AppError): Result<T> {
    return new Result<T>(false, undefined, error);
  }
}

export type ErrorOr<T> = Result<T>;

export class AppError {
  constructor(
    public readonly message: string,
    public readonly type: ErrorType = ErrorType.Unexpected,
    public readonly code?: string,
  ) {}
}

export enum ErrorType {
  NotFound = 'Not Found', // 404 - Resource not found
  Conflict = 'Conflict', // 409 - Resource conflict (e.g., duplicate)
  Unauthorized = 'Unauthorized', // 401 - Auth required or failed
  Forbidden = 'Forbidden', // 403 - Authenticated but not allowed
  BadRequest = 'Bad Request', // 400 - General client error
  Timeout = 'Timeout', // 408 or 504 - Operation took too long
  Unexpected = 'Unexpected', // 500 - Catch-all for unhandled errors
}

// Helper function to get trace ID from context

// Configuration for error types
interface ErrorConfig {
  statusCode: number;
  exceptionClass: new (response: any) => HttpException;
}

const ERROR_CONFIG: Record<ErrorType, ErrorConfig> = {
  [ErrorType.BadRequest]: {
    statusCode: 400,
    exceptionClass: BadRequestException,
  },
  [ErrorType.NotFound]: {
    statusCode: 404,
    exceptionClass: NotFoundException,
  },
  [ErrorType.Conflict]: {
    statusCode: 409,
    exceptionClass: ConflictException,
  },
  [ErrorType.Unauthorized]: {
    statusCode: 401,
    exceptionClass: UnauthorizedException,
  },
  [ErrorType.Forbidden]: {
    statusCode: 403,
    exceptionClass: ForbiddenException,
  },
  [ErrorType.Timeout]: {
    statusCode: 504,
    exceptionClass: GatewayTimeoutException,
  },
  [ErrorType.Unexpected]: {
    statusCode: 500,
    exceptionClass: InternalServerErrorException,
  },
};

// Helper function to format error message with trace ID
export function formatErrorMessage(
  message: string,
  errorType: ErrorType,
  statusCode: number,
  traceId?: string,
): {
  message: string;
  traceId: string;
  error: ErrorType;
  statusCode: number;
} {
  return {
    message,
    traceId: traceId ?? 'no-trace',
    error: errorType,
    statusCode: statusCode,
  };
}

// Factory function to create exceptions based on configuration
export function createException({
  errorType,
  message,
  traceId,
}: {
  errorType: ErrorType;
  message: string;
  traceId?: string;
}): HttpException {
  const config = ERROR_CONFIG[errorType];
  const errorResponse = formatErrorMessage(
    message,
    errorType,
    config.statusCode,
    traceId,
  );
  return new config.exceptionClass(errorResponse);
}

// Legacy mapping for backward compatibility (can be removed after migration)
export const errorTypeToException: Record<
  ErrorType,
  (message: string, traceId?: string) => HttpException
> = {
  [ErrorType.BadRequest]: (msg, traceId) =>
    createException({ errorType: ErrorType.BadRequest, message: msg, traceId }),
  [ErrorType.NotFound]: (msg, traceId) =>
    createException({ errorType: ErrorType.NotFound, message: msg, traceId }),
  [ErrorType.Conflict]: (msg, traceId) =>
    createException({ errorType: ErrorType.Conflict, message: msg, traceId }),
  [ErrorType.Unauthorized]: (msg, traceId) =>
    createException({
      errorType: ErrorType.Unauthorized,
      message: msg,
      traceId,
    }),
  [ErrorType.Forbidden]: (msg, traceId) =>
    createException({ errorType: ErrorType.Forbidden, message: msg, traceId }),
  [ErrorType.Timeout]: (msg, traceId) =>
    createException({ errorType: ErrorType.Timeout, message: msg, traceId }),
  [ErrorType.Unexpected]: (msg, traceId) =>
    createException({ errorType: ErrorType.Unexpected, message: msg, traceId }),
};

function mapErrorToException(
  error: {
    message: string;
    type: ErrorType;
  },
  traceId?: string,
): never {
  // Use the new configuration-driven approach
  const exception = createException({
    errorType: error.type,
    message: error.message,
    traceId,
  });
  throw exception;
}

export function handleResult<T>(result: Result<T>, traceId?: string): T {
  if (result.isSuccess) {
    return result.value!;
  }

  return mapErrorToException(result.error!, traceId);
}
