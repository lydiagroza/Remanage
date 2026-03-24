import { Request } from 'express';
import { JwtPayloadDto } from 'src/features/auth/contracts/jwt-payload.contract';

export type AuthenticatedRequest = Request & {
  user: JwtPayloadDto;
};

export type AuthenticatedRequestWithWorkspace = AuthenticatedRequest & {
  workspaceId?: string;
};

export type AuthenticatedSalonRequest = Request & {
  user: JwtPayloadDto;
};
