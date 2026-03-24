import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ControllerBase } from 'src/common/base/controller-base';
import { AuthenticatedRequestWithWorkspace } from 'src/common/types/request.type';
import {
  CreateCarRequest,
  GetCarsByWorkspaceRequest,
  GetWorkspaceCarsTotalKmRequest,
} from 'src/features/workspace/car/contracts';
import {
  CreateCarEndpoint,
  GetCarsByWorkspaceEndpoint,
  GetWorkspaceCarsTotalKmEndpoint,
} from 'src/features/workspace/car/decorators';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';
import { CarService } from './car.service';

@Controller('workspace/car')
export class CarController extends ControllerBase {
  constructor(
    private readonly carService: CarService,
    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }

  @Post('create')
  @CreateCarEndpoint()
  async createCar(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() dto: CreateCarRequest,
  ) {
    const result = await this.carService.createCar(req.workspaceId!, dto);
    return this.handleResult(result);
  }

  @Post('workspace')
  @GetCarsByWorkspaceEndpoint()
  async getWorkspaceCars(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() queryParams: GetCarsByWorkspaceRequest,
  ) {
    const result = await this.carService.getWorkspaceCars(
      req.workspaceId!,
      queryParams,
    );
    return this.handleResult(result);
  }

  @Post('workspace/total-km')
  @GetWorkspaceCarsTotalKmEndpoint()
  async getWorkspaceCarsTotalKm(
    @Req() req: AuthenticatedRequestWithWorkspace,
    @Body() dto: GetWorkspaceCarsTotalKmRequest,
  ) {
    const result = await this.carService.getWorkspaceCarsTotalKm(
      req.workspaceId!,
      dto,
    );
    return this.handleResult(result);
  }
}
