import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { zodToRegisterResource } from 'src/common/utils/zod-to-fields.util';
import {
  CarWhereSchema,
  CarWorkspaceResponse,
  GetCarsByWorkspaceRequest,
} from 'src/features/workspace/car/contracts';
import { QueryBuilderService } from 'src/infrastructure/query-builder/query-builder.service';
import { CarRepository } from 'src/features/workspace/car/car.repository';

@Injectable()
export class CarWorkspaceService {
  private readonly logger = new Logger(CarWorkspaceService.name);

  constructor(
    private readonly carRepository: CarRepository,
    private readonly queryBuilderService: QueryBuilderService,
  ) {
    this.queryBuilderService.registerResource('car', {
      fields: zodToRegisterResource(CarWhereSchema),
    });
  }

  async getWorkspaceCars(
    workspaceId: string,
    queryParams: GetCarsByWorkspaceRequest,
  ): Promise<ErrorOr<CarWorkspaceResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('car', queryParams);
      const queryWhere = prismaQuery.where as Prisma.CarWhereInput | undefined;
      const baseWhere: Prisma.CarWhereInput = queryWhere
        ? {
            AND: [queryWhere, { workspaceId, isDeleted: false }],
          }
        : {
            workspaceId,
            isDeleted: false,
          };

      const searchTerm = queryParams.searchValue?.trim();
      const where: Prisma.CarWhereInput =
        searchTerm && searchTerm.length > 0
          ? {
              AND: [
                baseWhere,
                {
                  OR: [
                    {
                      name: {
                        contains: searchTerm,
                        mode: 'insensitive',
                      },
                    },
                    {
                      plateNumber: {
                        contains: searchTerm,
                        mode: 'insensitive',
                      },
                    },
                  ],
                },
              ],
            }
          : baseWhere;

      const cars = await this.carRepository.findAll({
        where,
        skip: prismaQuery.skip,
        take: prismaQuery.take,
        orderBy:
          (prismaQuery.orderBy as Prisma.CarOrderByWithRelationInput) ?? {
            createdAt: 'desc',
          },
      });

      return Result.ok(
        cars.map((car) => ({
          id: car.id,
          name: car.name,
          plateNumber: car.plateNumber,
          consumtion: car.consumtion,
          workspaceId: car.workspaceId,
          createdAt: car.createdAt.toISOString(),
          updatedAt: car.updatedAt.toISOString(),
        })),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve workspace cars', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve workspace cars', ErrorType.Unexpected),
      );
    }
  }
}
