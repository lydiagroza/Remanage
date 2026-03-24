import { Injectable, Logger } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';
import {
  CategoryStatsResponse,
  GetCategoryStatsRequest,
} from 'src/features/workspace/category/contracts';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { ZodError } from 'zod';

dayjs.extend(utc);

function normalizePlaceKey(place: string): string {
  return place.trim().toLowerCase();
}

/** Prefer a more informative label when merging case variants (e.g. "kaufland" + "Kaufland"). */
function pickPlaceDisplayName(current: string, incoming: string): string {
  const a = current.trim();
  const b = incoming.trim();
  if (b.length > a.length) {
    return b;
  }
  if (a.length > b.length) {
    return a;
  }
  const upperCount = (s: string) => s.replace(/[^A-Z]/g, '').length;
  if (upperCount(b) !== upperCount(a)) {
    return upperCount(b) > upperCount(a) ? b : a;
  }
  return a;
}

@Injectable()
export class CategoryStatsService {
  private readonly logger = new Logger(CategoryStatsService.name);

  constructor(
    private readonly categoryRepository: CategoryRepository,
    private readonly prismaService: PrismaService,
  ) {}

  async getCategoryStats(
    workspaceId: string,
    categoryId: string,
    dto: GetCategoryStatsRequest,
  ): Promise<ErrorOr<CategoryStatsResponse>> {
    try {
      const category = await this.categoryRepository.findFirst({
        id: categoryId,
        workspaceId,
        isDeleted: false,
      });

      if (!category) {
        return Result.fail(
          new AppError(
            'Category not found in the current workspace',
            ErrorType.NotFound,
          ),
        );
      }

      const startDate = dayjs.utc(dto.startDate);
      const endDate = dayjs.utc(dto.endDate);

      const assignedUsers = await this.prismaService.userCategory.findMany({
        where: {
          workspaceId,
          categoryId,
        },
        select: {
          userId: true,
        },
      });
      const userIds = assignedUsers.map((item) => item.userId);

      const receipts = await this.prismaService.receipt.findMany({
        where: {
          workspaceId,
          categoryId,
          date: {
            gte: startDate.toDate(),
            lte: endDate.toDate(),
          },
        },
        select: {
          amount: true,
          place: true,
        },
      });

      const routes =
        userIds.length > 0
          ? await this.prismaService.route.findMany({
              where: {
                workspaceId,
                categoryId,
                userId: {
                  in: userIds,
                },
                date: {
                  gte: startDate.toDate(),
                  lte: endDate.toDate(),
                },
              },
              select: {
                startKm: true,
                endKm: true,
                car: {
                  select: {
                    consumtion: true,
                  },
                },
              },
            })
          : [];

      const totalReceiptAmount = receipts.reduce(
        (sum, receipt) => sum + Number(receipt.amount),
        0,
      );

      const receiptTotalsByName = new Map<
        string,
        { totalAmount: number; displayName: string }
      >();
      for (const receipt of receipts) {
        const key = normalizePlaceKey(receipt.place);
        const amount = Number(receipt.amount);
        const existing = receiptTotalsByName.get(key);
        if (existing) {
          receiptTotalsByName.set(key, {
            totalAmount: existing.totalAmount + amount,
            displayName: pickPlaceDisplayName(
              existing.displayName,
              receipt.place,
            ),
          });
        } else {
          receiptTotalsByName.set(key, {
            totalAmount: amount,
            displayName: receipt.place.trim(),
          });
        }
      }

      const receiptsByName = Array.from(receiptTotalsByName.values())
        .map(({ displayName: name, totalAmount }) => ({
          name,
          totalAmount,
          percentage:
            totalReceiptAmount > 0
              ? (totalAmount / totalReceiptAmount) * 100
              : 0,
        }))
        .sort((a, b) => b.totalAmount - a.totalAmount);

      const totalKm = routes.reduce((sum, route) => {
        if (route.endKm == null) {
          return sum;
        }

        return sum + Math.max(route.endKm - route.startKm, 0);
      }, 0);

      const totalFuel = routes.reduce((sum, route) => {
        if (route.endKm == null) {
          return sum;
        }

        const routeKm = Math.max(route.endKm - route.startKm, 0);
        return sum + (routeKm * route.car.consumtion) / 100;
      }, 0);

      return Result.ok({
        categoryId,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        totalReceiptAmount,
        totalRoutes: routes.length,
        totalKm,
        totalFuel,
        receiptsByName,
      });
    } catch (error) {
      this.logger.error('Failed to retrieve category stats', error);
      if (error instanceof ZodError) {
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      return Result.fail(
        new AppError('Failed to retrieve category stats', ErrorType.Unexpected),
      );
    }
  }
}
