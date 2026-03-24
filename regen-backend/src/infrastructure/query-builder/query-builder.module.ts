import { Global, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { QueryBuilderService } from './query-builder.service';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [QueryBuilderService],
  exports: [QueryBuilderService],
})
export class QueryBuilderModule {}
