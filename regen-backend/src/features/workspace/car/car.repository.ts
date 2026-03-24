import { Injectable, Logger } from '@nestjs/common';
import { Car, Prisma } from '@prisma/client';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';

@Injectable()
export class CarRepository extends BaseRepository<
  Car,
  Prisma.CarDelegate,
  'car',
  Prisma.CarCreateArgs,
  Prisma.CarUpdateArgs,
  Prisma.CarDeleteArgs,
  Prisma.CarWhereInput,
  Prisma.CarOrderByWithRelationInput
> {
  constructor(prisma: PrismaService) {
    super('car', prisma, new Logger(CarRepository.name));
  }
}
