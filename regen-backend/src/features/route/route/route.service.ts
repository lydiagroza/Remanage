import { Injectable } from '@nestjs/common';
import { ErrorOr } from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import {
  CreateRouteRequest,
  GetRoutesByWorkspaceRequest,
  GetMyRoutesRequest,
  GetMyRoutesResponse,
  RouteWorkspaceResponse,
  UpdateRouteEndKmRequest,
} from 'src/features/route/route/contracts';
import { RouteCreateService } from 'src/features/route/route/service/route-create.service';
import { RouteUpdateEndKmService } from 'src/features/route/route/service/route-update-end-km.service';
import { RouteWorkspaceService } from 'src/features/route/route/service/route-workspace.service';

@Injectable()
export class RouteService {
  constructor(
    private readonly routeCreateService: RouteCreateService,
    private readonly routeUpdateEndKmService: RouteUpdateEndKmService,
    private readonly routeWorkspaceService: RouteWorkspaceService,
  ) {}

  async createRoute(
    workspaceId: string,
    userId: string,
    dto: CreateRouteRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.routeCreateService.createRoute(workspaceId, userId, dto);
  }

  async updateRouteEndKm(
    workspaceId: string,
    userId: string,
    routeId: string,
    dto: UpdateRouteEndKmRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.routeUpdateEndKmService.updateEndKm(
      workspaceId,
      userId,
      routeId,
      dto,
    );
  }

  async getMyRoutes(
    workspaceId: string,
    userId: string,
    queryParams: GetMyRoutesRequest,
  ): Promise<ErrorOr<GetMyRoutesResponse[]>> {
    return this.routeWorkspaceService.getMyRoutes(workspaceId, userId, queryParams);
  }

  async getWorkspaceRoutes(
    workspaceId: string,
    queryParams: GetRoutesByWorkspaceRequest,
  ): Promise<ErrorOr<RouteWorkspaceResponse[]>> {
    return this.routeWorkspaceService.getWorkspaceRoutes(workspaceId, queryParams);
  }
}
