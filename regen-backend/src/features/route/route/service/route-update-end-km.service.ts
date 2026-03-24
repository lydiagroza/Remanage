import { Injectable, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { UpdateRouteEndKmRequest } from 'src/features/route/route/contracts';
import { RouteRepository } from 'src/features/route/route/route.repository';

@Injectable()
export class RouteUpdateEndKmService {
  private readonly logger = new Logger(RouteUpdateEndKmService.name);

  constructor(private readonly routeRepository: RouteRepository) {}

  async updateEndKm(
    workspaceId: string,
    userId: string,
    routeId: string,
    dto: UpdateRouteEndKmRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const route = await this.routeRepository.findFirst({
        id: routeId,
        workspaceId,
      });

      if (!route) {
        return Result.fail(
          new AppError('Route not found in this workspace', ErrorType.NotFound),
        );
      }

      if (route.userId !== userId) {
        return Result.fail(
          new AppError(
            'You can update only your own route',
            ErrorType.Forbidden,
          ),
        );
      }

      if (dto.endKm < route.startKm) {
        return Result.fail(
          new AppError(
            'End km cannot be lower than start km',
            ErrorType.BadRequest,
          ),
        );
      }

      await this.routeRepository.update({
        where: { id: route.id },
        data: { endKm: dto.endKm },
      });

      return Result.ok({ message: 'Route end km updated successfully' });
    } catch (error) {
      this.logger.error('Failed to update route end km', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to update route end km', ErrorType.Unexpected),
      );
    }
  }
}
