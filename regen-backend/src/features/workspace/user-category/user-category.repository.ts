import { Injectable, Logger } from '@nestjs/common';
import { Prisma, UserCategory } from '@prisma/client';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';

@Injectable()
export class UserCategoryRepository extends BaseRepository<
  UserCategory,
  Prisma.UserCategoryDelegate,
  'userCategory',
  Prisma.UserCategoryCreateArgs,
  Prisma.UserCategoryUpdateArgs,
  Prisma.UserCategoryDeleteArgs,
  Prisma.UserCategoryWhereInput,
  Prisma.UserCategoryOrderByWithRelationInput
> {
  constructor(prisma: PrismaService) {
    super('userCategory', prisma, new Logger(UserCategoryRepository.name));
  }

  async hasAssignmentInWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<boolean> {
    const count = await this.count({
      userId,
      workspaceId,
    });

    return count > 0;
  }

  async hasAssignmentToCategoryInWorkspace(
    userId: string,
    categoryId: string,
    workspaceId: string,
  ): Promise<boolean> {
    const count = await this.count({
      userId,
      categoryId,
      workspaceId,
    });

    return count > 0;
  }
}
