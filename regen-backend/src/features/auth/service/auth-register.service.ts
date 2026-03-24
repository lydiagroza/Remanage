import { Injectable, Logger } from '@nestjs/common';
import { Prisma, UserRole } from '@prisma/client';
import { randomBytes, scryptSync } from 'crypto';
import { sign } from 'jsonwebtoken';
import { ENV } from 'src/common/config/env.config';
import {
  AppError,
  ErrorOr,
  ErrorType,
  Result,
} from 'src/common/config/result-pattern.config';
import { formatEmail } from 'src/common/utils/formatEmail.util';
import { LoginResponse, RegisterRequest } from 'src/features/auth/contracts';
import { UserRepository } from 'src/features/management/user/user.repository';
import { WorkspaceRepository } from 'src/features/workspace/workspace/workspace.repository';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';
import { BlobService } from 'src/infrastructure/storage/blob.service';

@Injectable()
export class AuthRegisterService {
  private readonly logger = new Logger(AuthRegisterService.name);

  constructor(
    private readonly userRepository: UserRepository,
    private readonly workspaceRepository: WorkspaceRepository,
    private readonly prismaService: PrismaService,
    private readonly blobService: BlobService,
  ) {}

  async register(
    dto: RegisterRequest,
    avatarFile?: Express.Multer.File,
  ): Promise<ErrorOr<LoginResponse>> {
    try {
      const email = formatEmail(dto.email);
      const existingUser = await this.userRepository.findFirst({
        email,
        isDeleted: false,
      });

      if (existingUser) {
        this.logger.error(`Registration blocked: user already exists (email=${email})`);
        return Result.fail(
          new AppError('User already exists', ErrorType.Conflict),
        );
      }

      let avatarUrl = this.buildDefaultAvatarUrl(dto.firstName, dto.lastName);
      if (avatarFile) {
        const uploadResult = await this.blobService.uploadAvatarFile(avatarFile);
        if (!uploadResult.isSuccess) {
          this.logger.error('Registration failed while uploading avatar');
          return Result.fail(
            uploadResult.error ??
              new AppError('Failed to upload avatar file', ErrorType.Unexpected),
          );
        }

        avatarUrl = uploadResult.value!;
      }

      if (!avatarUrl) {
        this.logger.error('Registration failed while uploading avatar');
        return Result.fail(
          new AppError('Failed to upload avatar file', ErrorType.Unexpected),
        );
      }

      const createdUser = await this.prismaService.$transaction(async (tx) => {
        const workspaceResolution = await this.resolveWorkspace(dto, tx);
        if (!workspaceResolution) {
          throw new Error('Workspace not found and workspaceName is missing');
        }

        const password = this.hashPassword(dto.password);
        return this.userRepository.create(
          {
            data: {
              email,
              password,
              firstName: dto.firstName,
              lastName: dto.lastName,
              avatar: avatarUrl,
              workspaceId: workspaceResolution.workspaceId,
              role: workspaceResolution.isCreatedInRegisterFlow
                ? UserRole.ADMIN
                : UserRole.USER,
            },
          },
          tx,
        );
      });

      const jwt = this.generateJwt(createdUser.id, email);
      return Result.ok({ jwt });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        this.logger.error('Registration conflict from Prisma unique constraint', error);
        return Result.fail(
          new AppError('User already exists', ErrorType.Conflict),
        );
      }

      if (
        error instanceof Error &&
        error.message === 'Workspace not found and workspaceName is missing'
      ) {
        this.logger.error(
          'Registration failed: workspace not found and workspaceName missing',
          error,
        );
        return Result.fail(new AppError(error.message, ErrorType.BadRequest));
      }

      this.logger.error('Registration failed', error);
      return Result.fail(
        new AppError('Registration failed', ErrorType.Unexpected),
      );
    }
  }

  private async resolveWorkspace(
    dto: RegisterRequest,
    tx?: Prisma.TransactionClient,
  ): Promise<{ workspaceId: string; isCreatedInRegisterFlow: boolean } | null> {
    if (dto.workspaceId) {
      const workspace = await this.workspaceRepository.findFirst({
        id: dto.workspaceId,
      });
      if (workspace) {
        return {
          workspaceId: workspace.id,
          isCreatedInRegisterFlow: false,
        };
      }

      if (!dto.workspaceName) {
        return null;
      }
    }

    if (!dto.workspaceName) {
      return null;
    }

    const existingWorkspace = await this.workspaceRepository.findFirst({
      name: dto.workspaceName,
    });
    if (existingWorkspace) {
      return {
        workspaceId: existingWorkspace.id,
        isCreatedInRegisterFlow: false,
      };
    }

    const createdWorkspace = await this.workspaceRepository.create(
      {
        data: { name: dto.workspaceName },
      },
      tx,
    );
    return {
      workspaceId: createdWorkspace.id,
      isCreatedInRegisterFlow: true,
    };
  }

  private buildDefaultAvatarUrl(firstName: string, lastName: string): string {
    const seed = encodeURIComponent(`${firstName} ${lastName}`.trim());
    return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}`;
  }

  private hashPassword(rawPassword: string): string {
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(rawPassword, salt, 64).toString('hex');
    return `${salt}:${hash}`;
  }

  private generateJwt(userId: string, email: string): string {
    return sign({ userId, email: formatEmail(email) }, ENV.JWT_SECRET, {
      expiresIn: '7d',
    });
  }
}
