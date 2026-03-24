import { Body, Controller, Param, Patch, Post, Req } from '@nestjs/common';
import { ControllerBase } from 'src/common/base/controller-base';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import {
  CreateRouteRequest,
  GetRoutesByWorkspaceRequest,
  GetMyRoutesRequest,
  UpdateRouteEndKmRequest,
} from 'src/features/route/route/contracts';
import {
  CreateRouteEndpoint,
  GetRoutesByWorkspaceEndpoint,
  GetMyRoutesEndpoint,
  UpdateRouteEndKmEndpoint,
} from 'src/features/route/route/decorators';
import { RouteService } from './route.service';

@Controller('workspace/route')
export class RouteController extends ControllerBase {
  constructor(
    private readonly routeService: RouteService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Post('create')
  @CreateRouteEndpoint()
  async createRoute(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() dto: CreateRouteRequest,
  ) {
    const result = await this.routeService.createRoute(
      req.workspaceId!,
      req.user.userId,
      dto,
    );
    return this.handleResult(result);
  }

  @Post('my-routes')
  @GetMyRoutesEndpoint()
  async getMyRoutes(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetMyRoutesRequest,
  ) {
    const result = await this.routeService.getMyRoutes(
      req.workspaceId!,
      req.user.userId,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Post('workspace')
  @GetRoutesByWorkspaceEndpoint()
  async getWorkspaceRoutes(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetRoutesByWorkspaceRequest,
  ) {
    const result = await this.routeService.getWorkspaceRoutes(
      req.workspaceId!,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Patch('update/:routeId/end-km')
  @UpdateRouteEndKmEndpoint()
  async updateRouteEndKm(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Param('routeId') routeId: string,
    @Body() dto: UpdateRouteEndKmRequest,
  ) {
    const result = await this.routeService.updateRouteEndKm(
      req.workspaceId!,
      req.user.userId,
      routeId,
      dto,
    );
    return this.handleResult(result);
  }
}
