import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { WorkspaceGuard } from 'src/common/guards/workspace.guard';
import { AuthController } from 'src/features/auth/auth.controller';
import { AuthService } from 'src/features/auth/auth.service';
import { AuthCurrentUserService } from 'src/features/auth/service/auth-current-user.service';
import { AuthCurrentWorkspaceService } from 'src/features/auth/service/auth-current-workspace.service';
import { AuthLoginService } from 'src/features/auth/service/auth-login.service';
import { AuthRegisterService } from 'src/features/auth/service/auth-register.service';
import { AvatarFileValidationPipe } from 'src/features/auth/pipes/avatar-file-validation.pipe';
import { UserRepository } from 'src/features/management/user/user.repository';
import { WorkspaceRepository } from 'src/features/workspace/workspace/workspace.repository';
import { JwtStrategy } from 'src/features/auth/strategy/jwt.strategy';
import { PrismaModule } from 'src/infrastructure/prisma/prisma.module';
import { BlobService } from 'src/infrastructure/storage/blob.service';

@Module({
  imports: [PassportModule, PrismaModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthCurrentUserService,
    AuthCurrentWorkspaceService,
    AuthLoginService,
    AuthRegisterService,
    JwtStrategy,
    JwtAuthGuard,
    WorkspaceGuard,
    UserRepository,
    WorkspaceRepository,
    BlobService,
    AvatarFileValidationPipe,
  ],
  exports: [AuthService],
})
export class AuthModule {}
