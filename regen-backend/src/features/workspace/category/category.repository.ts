import { Injectable, Logger } from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BaseRepository } from 'src/infrastructure/repository/base.repository';

export type CategoryWithAssignedUsersPreview = Prisma.CategoryGetPayload<{
  select: {
    id: true;
    name: true;
    workspaceId: true;
    createdAt: true;
    updatedAt: true;
    userCategories: {
      select: {
        user: {
          select: {
            id: true;
            firstName: true;
            lastName: true;
            avatar: true;
          };
        };
      };
    };
    _count: {
      select: {
        userCategories: true;
      };
    };
  };
}>;

@Injectable()
export class CategoryRepository extends BaseRepository<
  Category,
  Prisma.CategoryDelegate,
  'category',
  Prisma.CategoryCreateArgs,
  Prisma.CategoryUpdateArgs,
  Prisma.CategoryDeleteArgs,
  Prisma.CategoryWhereInput,
  Prisma.CategoryOrderByWithRelationInput
> {
  constructor(prisma: PrismaService) {
    super('category', prisma, new Logger(CategoryRepository.name));
  }

  async findAllWithAssignedUsersPreview(options?: {
    where?: Prisma.CategoryWhereInput;
    skip?: number;
    take?: number;
    orderBy?: Prisma.CategoryOrderByWithRelationInput;
  }): Promise<CategoryWithAssignedUsersPreview[]> {
    return this.prisma.category.findMany({
      where: options?.where,
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy,
      select: {
        id: true,
        name: true,
        workspaceId: true,
        createdAt: true,
        updatedAt: true,
        userCategories: {
          where: {
            user: {
              isDeleted: false,
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
          take: 3,
          select: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
          },
        },
        _count: {
          select: {
            userCategories: {
              where: {
                user: {
                  isDeleted: false,
                },
              },
            },
          },
        },
      },
    });
  }
}
