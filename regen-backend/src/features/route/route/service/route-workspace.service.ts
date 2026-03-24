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
  GetRoutesByWorkspaceRequest,
  RouteWorkspaceResponse,
  GetMyRoutesRequest,
  GetMyRoutesResponse,
  RouteWhereSchema,
} from 'src/features/route/route/contracts';
import { RouteRepository } from 'src/features/route/route/route.repository';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { QueryBuilderService } from 'src/infrastructure/query-builder/query-builder.service';

@Injectable()
export class RouteWorkspaceService {
  private readonly logger = new Logger(RouteWorkspaceService.name);

  constructor(
    private readonly routeRepository: RouteRepository,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly prismaService: PrismaService,
  ) {
    this.queryBuilderService.registerResource('route', {
      fields: zodToRegisterResource(RouteWhereSchema),
    });
  }

  async getMyRoutes(
    workspaceId: string,
    userId: string,
    queryParams: GetMyRoutesRequest,
  ): Promise<ErrorOr<GetMyRoutesResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('route', queryParams);
      const queryWhere = prismaQuery.where as Prisma.RouteWhereInput | undefined;
      const where: Prisma.RouteWhereInput = queryWhere
        ? {
            AND: [queryWhere, { workspaceId, userId }],
          }
        : {
            workspaceId,
            userId,
          };
      const orderBy = prismaQuery.orderBy as
        | Prisma.RouteOrderByWithRelationInput
        | Prisma.RouteOrderByWithRelationInput[]
        | undefined;

      const routes = await this.prismaService.route.findMany({
        where,
        skip: prismaQuery.skip,
        take: prismaQuery.take,
        orderBy: orderBy ?? { createdAt: 'desc' },
        include: {
          car: true,
          routeItems: {
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      return Result.ok(
        routes.map((route) => ({
          id: route.id,
          startKm: route.startKm,
          endKm: route.endKm,
          date: route.date.toISOString(),
          carId: route.carId,
          car: {
            id: route.car.id,
            name: route.car.name,
            plateNumber: route.car.plateNumber,
            consumtion: route.car.consumtion,
            workspaceId: route.car.workspaceId,
            createdAt: route.car.createdAt.toISOString(),
            updatedAt: route.car.updatedAt.toISOString(),
          },
          workspaceId: route.workspaceId,
          categoryId: route.categoryId,
          createdAt: route.createdAt.toISOString(),
          updatedAt: route.updatedAt.toISOString(),
          routeItems: route.routeItems.map((item) => ({
            id: item.id,
            name: item.name,
            order: item.order,
            routeId: item.routeId,
            workspaceId: item.workspaceId,
            createdAt: item.createdAt.toISOString(),
            updatedAt: item.updatedAt.toISOString(),
          })),
        })),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve my routes', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve my routes', ErrorType.Unexpected),
      );
    }
  }

  async getWorkspaceRoutes(
    workspaceId: string,
    queryParams: GetRoutesByWorkspaceRequest,
  ): Promise<ErrorOr<RouteWorkspaceResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('route', queryParams);
      const queryWhere = prismaQuery.where as Prisma.RouteWhereInput | undefined;
      const where: Prisma.RouteWhereInput = queryWhere
        ? {
            AND: [queryWhere, { workspaceId }],
          }
        : {
            workspaceId,
          };
      const orderBy = prismaQuery.orderBy as
        | Prisma.RouteOrderByWithRelationInput
        | Prisma.RouteOrderByWithRelationInput[]
        | undefined;

      const routes = await this.prismaService.route.findMany({
        where,
        skip: prismaQuery.skip,
        take: prismaQuery.take,
        orderBy: orderBy ?? { createdAt: 'desc' },
        include: {
          car: true,
          user: true,
          routeItems: {
            orderBy: {
              order: 'asc',
            },
          },
        },
      });

      return Result.ok(
        routes.map((route) => ({
          id: route.id,
          startKm: route.startKm,
          endKm: route.endKm,
          date: route.date.toISOString(),
          userId: route.userId,
          firstName: route.user.firstName,
          lastName: route.user.lastName,
          avatar: route.user.avatar,
          carId: route.carId,
          car: {
            id: route.car.id,
            name: route.car.name,
            plateNumber: route.car.plateNumber,
            consumtion: route.car.consumtion,
            workspaceId: route.car.workspaceId,
            createdAt: route.car.createdAt.toISOString(),
            updatedAt: route.car.updatedAt.toISOString(),
          },
          workspaceId: route.workspaceId,
          createdAt: route.createdAt.toISOString(),
          updatedAt: route.updatedAt.toISOString(),
          routeItems: route.routeItems.map((item) => ({
            id: item.id,
            name: item.name,
            order: item.order,
            routeId: item.routeId,
            workspaceId: item.workspaceId,
            createdAt: item.createdAt.toISOString(),
            updatedAt: item.updatedAt.toISOString(),
          })),
        })),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve workspace routes', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve workspace routes', ErrorType.Unexpected),
      );
    }
  }
}
