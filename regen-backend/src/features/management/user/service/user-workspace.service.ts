import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { zodToRegisterResource } from 'src/common/utils/zod-to-fields.util';
import {
  GetUsersByWorkspaceRequest,
  UserWhereSchema,
  UserWorkspaceResponse,
} from 'src/features/management/user/contracts';
import { UserRepository } from 'src/features/management/user/user.repository';
import { QueryBuilderService } from 'src/infrastructure/query-builder/query-builder.service';

@Injectable()
export class UserWorkspaceService {
  private readonly logger = new Logger(UserWorkspaceService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly queryBuilderService: QueryBuilderService,
  ) {
    this.queryBuilderService.registerResource('user', {
      fields: zodToRegisterResource(UserWhereSchema),
    });
  }

  async getWorkspaceUsers(
    workspaceId: string,
    queryParams: GetUsersByWorkspaceRequest,
  ): Promise<ErrorOr<UserWorkspaceResponse[]>> {
    try {
      const prismaQuery = this.queryBuilderService.query('user', queryParams);
      const queryWhere = prismaQuery.where as Prisma.UserWhereInput | undefined;
      const searchValue = queryParams.searchValue?.trim();
      const searchWhere: Prisma.UserWhereInput | undefined = searchValue
        ? {
            OR: [
              {
                firstName: {
                  contains: searchValue,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
              {
                lastName: {
                  contains: searchValue,
                  mode: Prisma.QueryMode.insensitive,
                },
              },
            ],
          }
        : undefined;

      const andConditions: Prisma.UserWhereInput[] = [
        {
          workspaceId,
          isDeleted: false,
        },
      ];

      if (queryWhere) {
        andConditions.push(queryWhere);
      }

      if (searchWhere) {
        andConditions.push(searchWhere);
      }

      const where: Prisma.UserWhereInput =
        andConditions.length === 1 ? andConditions[0] : { AND: andConditions };

      const users = await this.userRepository.findAll({
        where,
        skip: prismaQuery.skip,
        take: prismaQuery.take,
        orderBy:
          (prismaQuery.orderBy as Prisma.UserOrderByWithRelationInput) ?? {
            createdAt: 'desc',
          },
      });

      return Result.ok(
        users.map((user) => ({
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          avatar: user.avatar,
          role: user.role,
          workspaceId: user.workspaceId,
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
        })),
      );
    } catch (error) {
      this.logger.error('Failed to retrieve workspace users', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }
      return Result.fail(
        new AppError(
          'Failed to retrieve workspace users',
          ErrorType.Unexpected,
        ),
      );
    }
  }
}
