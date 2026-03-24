import { Injectable, PipeTransform } from '@nestjs/common';
import {
  ErrorType,
  createException,
} from 'src/common/config/result-pattern.config';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

const ALLOWED_AVATAR_FILE_EXTENSIONS = /\.(jpg|jpeg|png|webp)$/i;
const MAX_AVATAR_FILE_SIZE = 5 * 1024 * 1024;

@Injectable()
export class AvatarFileValidationPipe
  implements PipeTransform<Express.Multer.File | undefined>
{
  constructor(private readonly traceContext: TraceContextService) {}

  transform(value: Express.Multer.File | undefined): Express.Multer.File | undefined {
    if (!value) {
      return value;
    }

    if (value.size > MAX_AVATAR_FILE_SIZE) {
      throw createException({
        errorType: ErrorType.BadRequest,
        message: `Validation failed (expected size is less than ${MAX_AVATAR_FILE_SIZE})`,
        traceId: this.traceContext.getTraceId(),
      });
    }

    if (!ALLOWED_AVATAR_FILE_EXTENSIONS.test(value.originalname)) {
      throw createException({
        errorType: ErrorType.BadRequest,
        message: 'Invalid avatar file type. Allowed types: jpg, jpeg, png, webp',
        traceId: this.traceContext.getTraceId(),
      });
    }

    return value;
  }
}
