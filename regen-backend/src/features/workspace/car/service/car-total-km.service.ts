import { Injectable, Logger } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { CarRepository } from 'src/features/workspace/car/car.repository';
import {
  GetWorkspaceCarsTotalKmRequest,
  WorkspaceCarTotalKmResponse,
} from 'src/features/workspace/car/contracts';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { ZodError } from 'zod';

dayjs.extend(utc);

@Injectable()
export class CarTotalKmService {
  private readonly logger = new Logger(CarTotalKmService.name);

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly carRepository: CarRepository,
    private readonly prismaService: PrismaService,
  ) {}

  async getWorkspaceCarsTotalKm(
    workspaceId: string,
    dto: GetWorkspaceCarsTotalKmRequest,
  ): Promise<ErrorOr<WorkspaceCarTotalKmResponse[]>> {
    try {
      const category = await this.categoryRepository.findFirst({
        id: dto.categoryId,
        workspaceId,
        isDeleted: false,
      });

      if (!category) {
        return Result.fail(
          new AppError(
            'Category not found in the current workspace',
            ErrorType.NotFound,
          ),
        );
      }

      const cars = await this.carRepository.findAll({
        where: {
          workspaceId,
          isDeleted: false,
        },
      });

      const assignedUsers = await this.prismaService.userCategory.findMany({
        where: {
          workspaceId,
          categoryId: dto.categoryId,
        },
        select: { userId: true },
      });
      const userIdsInCategory = assignedUsers.map((u) => u.userId);

      const startDate = dayjs.utc(dto.startDate);
      const endDate = dayjs.utc(dto.endDate);

      const routes =
        userIdsInCategory.length > 0
          ? await this.prismaService.route.findMany({
              where: {
                workspaceId,
                categoryId: dto.categoryId,
                userId: { in: userIdsInCategory },
                AND: [
                  {
                    date: {
                      gte: startDate.toDate(),
                    },
                  },
                  {
                    date: {
                      lte: endDate.toDate(),
                    },
                  },
                ],
              },
              select: {
                carId: true,
                startKm: true,
                endKm: true,
              },
            })
          : [];

      const totalKmByCarId = new Map<string, number>();
      const routeCountByCarId = new Map<string, number>();
      for (const route of routes) {
        const routeKm =
          route.endKm == null
            ? 0
            : Math.max(Number(route.endKm - route.startKm), 0);
        const current = totalKmByCarId.get(route.carId) ?? 0;
        totalKmByCarId.set(route.carId, current + routeKm);

        if (route.endKm != null) {
          const currentRouteCount = routeCountByCarId.get(route.carId) ?? 0;
          routeCountByCarId.set(route.carId, currentRouteCount + 1);
        }
      }

      return Result.ok(
        cars.map((car) => {
          const totalKm = totalKmByCarId.get(car.id) ?? 0;
          const routeCount = routeCountByCarId.get(car.id) ?? 0;
          const averageLiterConsumed =
            routeCount > 0
              ? (totalKm / routeCount) * (car.consumtion / 100)
              : 0;

          return {
            id: car.id,
            name: car.name,
            plateNumber: car.plateNumber,
            consumtion: car.consumtion,
            totalKm,
            averageLiterConsumed,
          };
        }),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve workspace cars total km', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError(
          'Failed to retrieve workspace cars total km',
          ErrorType.Unexpected,
        ),
      );
    }
  }
}
