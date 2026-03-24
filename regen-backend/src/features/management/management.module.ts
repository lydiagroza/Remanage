import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { AdminGuard } from 'src/common/guards/admin.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { ManagerGuard } from 'src/common/guards/manager.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import { UserDeleteService } from 'src/features/management/user/service/user-delete.service';
import { UserWorkspaceService } from 'src/features/management/user/service/user-workspace.service';
import { UserController } from 'src/features/management/user/user.controller';
import { UserRepository } from 'src/features/management/user/user.repository';
import { UserService } from 'src/features/management/user/user.service';
import { RouteController } from 'src/features/route/route/route.controller';
import { RouteRepository } from 'src/features/route/route/route.repository';
import { RouteService } from 'src/features/route/route/route.service';
import { RouteCreateService } from 'src/features/route/route/service/route-create.service';
import { RouteUpdateEndKmService } from 'src/features/route/route/service/route-update-end-km.service';
import { RouteWorkspaceService } from 'src/features/route/route/service/route-workspace.service';
import { CarController } from 'src/features/workspace/car/car.controller';
import { CarRepository } from 'src/features/workspace/car/car.repository';
import { CarService } from 'src/features/workspace/car/car.service';
import { CarCreateService } from 'src/features/workspace/car/service/car-create.service';
import { CarTotalKmService } from 'src/features/workspace/car/service/car-total-km.service';
import { CarWorkspaceService } from 'src/features/workspace/car/service/car-workspace.service';
import { CategoryController } from 'src/features/workspace/category/category.controller';
import { CategoryRepository } from 'src/features/workspace/category/category.repository';
import { CategoryService } from 'src/features/workspace/category/category.service';
import { CategoryCreateService } from 'src/features/workspace/category/service/category-create.service';
import { CategoryAssignUsersService } from 'src/features/workspace/category/service/category-assign-users.service';
import { CategoryStatsService } from 'src/features/workspace/category/service/category-stats.service';
import { CategoryWorkspaceService } from 'src/features/workspace/category/service/category-workspace.service';
import { ReceiptController } from 'src/features/workspace/receipt/receipt.controller';
import { ReceiptRepository } from 'src/features/workspace/receipt/receipt.repository';
import { ReceiptService } from 'src/features/workspace/receipt/receipt.service';
import { ReceiptCreateService } from 'src/features/workspace/receipt/service/receipt-create.service';
import { ReceiptBlobService } from 'src/features/workspace/receipt/service/receipt-blob.service';
import { ReceiptWorkspaceService } from 'src/features/workspace/receipt/service/receipt-workspace.service';
import { UserCategoryRepository } from 'src/features/workspace/user-category/user-category.repository';
import { WorkspaceController } from 'src/features/workspace/workspace/workspace.controller';
import { WorkspaceRepository } from 'src/features/workspace/workspace/workspace.repository';
import { WorkspaceService } from 'src/features/workspace/workspace/workspace.service';
import { PrismaModule } from 'src/infrastructure/prisma/prisma.module';
import { BlobService } from 'src/infrastructure/storage/blob.service';

@Module({
  imports: [PassportModule, PrismaModule],
  controllers: [
    UserController,
    CategoryController,
    CarController,
    RouteController,
    ReceiptController,
    WorkspaceController,
  ],
  providers: [
    UserService,
    UserDeleteService,
    UserWorkspaceService,
    UserRepository,
    CategoryService,
    CategoryCreateService,
    CategoryAssignUsersService,
    CategoryStatsService,
    CategoryWorkspaceService,
    CategoryRepository,
    CarService,
    CarCreateService,
    CarTotalKmService,
    CarWorkspaceService,
    CarRepository,
    RouteService,
    RouteCreateService,
    RouteUpdateEndKmService,
    RouteWorkspaceService,
    RouteRepository,
    ReceiptService,
    ReceiptBlobService,
    ReceiptCreateService,
    ReceiptWorkspaceService,
    ReceiptRepository,
    WorkspaceService,
    WorkspaceRepository,
    UserCategoryRepository,
    BlobService,
    JwtAuthGuard,
    WorkspaceGuard,
    AdminGuard,
    ManagerGuard,
  ],
})
export class ManagementModule {}
