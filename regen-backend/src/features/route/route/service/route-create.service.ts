import { Injectable, Logger } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { CreateRouteRequest } from 'src/features/route/route/contracts';
import { RouteRepository } from 'src/features/route/route/route.repository';
import { CarRepository } from 'src/features/workspace/car/car.repository';
import { UserCategoryRepository } from 'src/features/workspace/user-category/user-category.repository';

dayjs.extend(utc);

@Injectable()
export class RouteCreateService {
  private readonly logger = new Logger(RouteCreateService.name);

  constructor(
    private readonly routeRepository: RouteRepository,
    private readonly carRepository: CarRepository,
    private readonly userCategoryRepository: UserCategoryRepository,
  ) {}

  async createRoute(
    workspaceId: string,
    userId: string,
    dto: CreateRouteRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      const isAssignedToCategory =
        await this.userCategoryRepository.hasAssignmentToCategoryInWorkspace(
          userId,
          dto.categoryId,
          workspaceId,
        );

      if (!isAssignedToCategory) {
        return Result.fail(
          new AppError(
            'You are not assigned to the selected category in this workspace',
            ErrorType.Forbidden,
          ),
        );
      }

      const car = await this.carRepository.findFirst({
        id: dto.carId,
        workspaceId,
        isDeleted: false,
      });

      if (!car) {
        return Result.fail(
          new AppError(
            'You are not assigned to the selected car in this workspace',
            ErrorType.Forbidden,
          ),
        );
      }

      await this.routeRepository.create({
        data: {
          startKm: dto.startKm,
          date: dayjs.utc(dto.date).toDate(),
          carId: dto.carId,
          categoryId: dto.categoryId,
          workspaceId,
          userId,
          routeItems: {
            create: dto.routeItems.map((item) => ({
              name: item.name,
              order: item.order,
              workspaceId,
            })),
          },
        },
      });

      return Result.ok({ message: 'Route created successfully' });
    } catch (error) {
      this.logger.error('Failed to create route', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(new AppError('Failed to create route', ErrorType.Unexpected));
    }
  }
}
