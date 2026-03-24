import { Injectable, Logger } from '@nestjs/common';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { MutationResponse } from 'src/common/types/response.type';
import { CreateCarRequest } from 'src/features/workspace/car/contracts';
import { CarRepository } from 'src/features/workspace/car/car.repository';

@Injectable()
export class CarCreateService {
  private readonly logger = new Logger(CarCreateService.name);

  constructor(private readonly carRepository: CarRepository) {}

  async createCar(
    workspaceId: string,
    dto: CreateCarRequest,
  ): Promise<ErrorOr<MutationResponse>> {
    try {
      await this.carRepository.create({
        data: {
          name: dto.name,
          plateNumber: dto.plateNumber,
          consumtion: dto.consumtion,
          workspaceId,
        },
      });

      return Result.ok({ message: 'Car created successfully' });
    } catch (error) {
      this.logger.error('Failed to create car', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(new AppError('Failed to create car', ErrorType.Unexpected));
    }
  }
}
