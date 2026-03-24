import { Injectable } from '@nestjs/common';
import {
  ErrorOr,
} from 'src/common/config/result-pattern.config';
import {
  CurrentUserResponse,
  CurrentWorkspaceResponse,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
} from 'src/features/auth/contracts';
import { AuthCurrentUserService } from 'src/features/auth/service/auth-current-user.service';
import { AuthCurrentWorkspaceService } from 'src/features/auth/service/auth-current-workspace.service';
import { AuthLoginService } from 'src/features/auth/service/auth-login.service';
import { AuthRegisterService } from 'src/features/auth/service/auth-register.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly authCurrentUserService: AuthCurrentUserService,
    private readonly authCurrentWorkspaceService: AuthCurrentWorkspaceService,
    private readonly authLoginService: AuthLoginService,
    private readonly authRegisterService: AuthRegisterService,
  ) {}

  async currentUser(
    userId: string,
  ): Promise<ErrorOr<CurrentUserResponse>> {
    return this.authCurrentUserService.currentUser(userId);
  }

  async login(dto: LoginRequest): Promise<ErrorOr<LoginResponse>> {
    return this.authLoginService.login(dto);
  }

  async currentWorkspace(
    workspaceId: string,
  ): Promise<ErrorOr<CurrentWorkspaceResponse>> {
    return this.authCurrentWorkspaceService.currentWorkspace(workspaceId);
  }

  async register(
    dto: RegisterRequest,
    avatarFile?: Express.Multer.File,
  ): Promise<ErrorOr<LoginResponse>> {
    return this.authRegisterService.register(dto, avatarFile);
  }

}
