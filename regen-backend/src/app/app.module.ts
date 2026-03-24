import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { ScheduleModule } from '@nestjs/schedule';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';
import { join } from 'path';
import { THROTTLE_CONFIG } from 'src/common/constants/throttle.constant';
import { NormalizeDiacriticsPipe } from 'src/common/pipes/normalize-diacritics.pipe';
import { ZodExceptionFilter } from 'src/common/pipes/zod-exception-filter.pipe';
import { AuthModule } from 'src/features/auth/auth.module';
import { HealthCheckModule } from 'src/features/health-check/health-check.module';
import { ManagementModule } from 'src/features/management/management.module';
import { QueryBuilderModule } from 'src/infrastructure/query-builder/query-builder.module';
import { TraceIdMiddleware } from 'src/infrastructure/tracing/middleware/trace-id.middleware';
import { TracingModule } from 'src/infrastructure/tracing/tracing.module';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'src', 'www'),
      serveRoot: '/static',
    }),
    TracingModule,
    QueryBuilderModule,
    HealthCheckModule,
    AuthModule,
    ManagementModule,
    ThrottlerModule.forRoot([THROTTLE_CONFIG.default]),
    PassportModule.register({ session: true }),
  ],
  controllers: [],
  providers: [
    AppService,
    {
      provide: APP_PIPE,
      useClass: NormalizeDiacriticsPipe,
    },
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
    {
      provide: APP_FILTER,
      useClass: ZodExceptionFilter,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TraceIdMiddleware).forRoutes({
      path: '*',
      method: RequestMethod.ALL,
    });
  }
}
