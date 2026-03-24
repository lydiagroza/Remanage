import { Injectable } from '@nestjs/common';
import { ErrorOr } from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import {
  CarWorkspaceResponse,
  CreateCarRequest,
  GetCarsByWorkspaceRequest,
  GetWorkspaceCarsTotalKmRequest,
  WorkspaceCarTotalKmResponse,
} from 'src/features/workspace/car/contracts';
import { CarCreateService } from 'src/features/workspace/car/service/car-create.service';
import { CarTotalKmService } from 'src/features/workspace/car/service/car-total-km.service';
import { CarWorkspaceService } from 'src/features/workspace/car/service/car-workspace.service';

@Injectable()
export class CarService {
  constructor(
    private readonly carCreateService: CarCreateService,
    private readonly carWorkspaceService: CarWorkspaceService,
    private readonly carTotalKmService: CarTotalKmService,
  ) {}

  async createCar(
    workspaceId: string,
    dto: CreateCarRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    return this.carCreateService.createCar(workspaceId, dto);
  }

  async getWorkspaceCars(
    workspaceId: string,
    queryParams: GetCarsByWorkspaceRequest,
  ): Promise<ErrorOr<CarWorkspaceResponse[]>> {
    return this.carWorkspaceService.getWorkspaceCars(workspaceId, queryParams);
  }

  async getWorkspaceCarsTotalKm(
    workspaceId: string,
    dto: GetWorkspaceCarsTotalKmRequest,
  ): Promise<ErrorOr<WorkspaceCarTotalKmResponse[]>> {
    return this.carTotalKmService.getWorkspaceCarsTotalKm(workspaceId, dto);
  }
}
