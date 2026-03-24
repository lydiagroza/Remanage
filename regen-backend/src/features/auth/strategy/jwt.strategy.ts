import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ENV } from 'src/common/config/env.config';
import { formatEmail } from 'src/common/utils/formatEmail.util';
import { JwtPayloadDto } from 'src/features/auth/contracts';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: ENV.JWT_SECRET,
      passReqToCallback: true,
    });
  }

  async validate(_req: any, payload: JwtPayloadDto): Promise<JwtPayloadDto> {
    return {
      email: formatEmail(payload.email),
      userId: payload.userId,
    };
  }
}
