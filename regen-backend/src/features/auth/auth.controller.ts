import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { ControllerBase } from 'src/common/base/controller-base';
import {
  AuthenticatedRequest,
  AuthenticatedRequestWithWorkspace,
} from 'src/common/types/request.type';
import { AuthService } from 'src/features/auth/auth.service';
import { LoginRequest, RegisterRequest } from 'src/features/auth/contracts';
import {
  CurrentUserEndpoint,
  CurrentWorkspaceEndpoint,
  LoginEndpoint,
  RegisterEndpoint,
} from 'src/features/auth/decorators';
import { AvatarFileValidationPipe } from 'src/features/auth/pipes/avatar-file-validation.pipe';
import { TraceContextService } from 'src/infrastructure/tracing/trace-context.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController extends ControllerBase {
  constructor(
    private readonly authService: AuthService,

    traceContext: TraceContextService,
  ) {
    super(traceContext);
  }
  @Get('current')
  @CurrentUserEndpoint()
  async getCurrentUser(@Req() req: AuthenticatedRequest) {
    const result = await this.authService.currentUser(req.user.userId);
    return this.handleResult(result);
  }

  @Get('current-workspace')
  @CurrentWorkspaceEndpoint()
  async getCurrentWorkspace(@Req() req: AuthenticatedRequestWithWorkspace) {
    const result = await this.authService.currentWorkspace(req.workspaceId!);
    return this.handleResult(result);
  }

  @Post('login')
  @LoginEndpoint()
  async login(@Body() dto: LoginRequest) {
    const result = await this.authService.login(dto);
    return this.handleResult(result);
  }

  @Post('register')
  @RegisterEndpoint()
  @UseInterceptors(FileInterceptor('avatar'))
  async register(
    @Body() dto: RegisterRequest,
    @UploadedFile(AvatarFileValidationPipe) avatarFile?: Express.Multer.File,
  ) {
    const result = await this.authService.register(dto, avatarFile);
    return this.handleResult(result);
  }
}
