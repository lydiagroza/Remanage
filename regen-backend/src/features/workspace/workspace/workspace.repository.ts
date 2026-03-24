import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';

@Injectable()
export class WorkspaceRepository extends BaseRepository<
  any,
  any,
  any,
  any,
  any,
  any,
  any,
  any
> {
  constructor(prisma: PrismaService) {
    super('workspace', prisma, new Logger(WorkspaceRepository.name));
  }
}
