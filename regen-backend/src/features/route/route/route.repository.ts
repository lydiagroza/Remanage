import { Injectable, Logger } from '@nestjs/common';
import { Prisma, Route } from '@prisma/client';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

@Injectable()
export class RouteRepository extends BaseRepository<
  Route,
  Prisma.RouteDelegate,
  'route',
  Prisma.RouteCreateArgs,
  Prisma.RouteUpdateArgs,
  Prisma.RouteDeleteArgs,
  Prisma.RouteWhereInput,
  Prisma.RouteOrderByWithRelationInput
> {
  constructor(prisma: PrismaService) {
    super('route', prisma, new Logger(RouteRepository.name));
  }
}
