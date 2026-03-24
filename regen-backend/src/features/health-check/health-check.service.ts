import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/infrastructure/prisma/prisma.service';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
 
}

export interface ServiceHealth {
  status: 'healthy' | 'unhealthy';
  responseTime?: number;
  error?: string;
}

@Injectable()
export class HealthCheckService {
  constructor(
    private readonly prismaService: PrismaService,
  ) {}

  async checkHealth(): Promise<HealthCheckResult> {
    const timestamp = new Date().toISOString();
    const uptime = process.uptime();

    // Check database health
    // const databaseHealth = await this.checkDatabase();

    // Check Redis health
    const redisHealth = true;

    // Determine overall status
    // const isHealthy =
    //   databaseHealth.status === 'healthy' && redisHealth.status === 'healthy';

    return {
      status: 'healthy',
      timestamp,
      uptime,
     
    };
  }

  // private async checkDatabase(): Promise<ServiceHealth> {
  //   const startTime = Date.now();

  //   try {
  //     // Simple query to check database connectivity
  //     await this.prismaService.$queryRaw`SELECT 1`;

  //     return {
  //       status: 'healthy',
  //       responseTime: Date.now() - startTime,
  //     };
  //   } catch (error) {
  //     return {
  //       status: 'unhealthy',
  //       responseTime: Date.now() - startTime,
  //       error:
  //         error instanceof Error ? error.message : 'Unknown database error',
  //     };
  //   }
  // }


  getLiveness(): { status: string; timestamp: string } {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
    };
  }

  // async getReadiness(): Promise<{
  //   status: string;
  //   timestamp: string;
  //   services: string[];
  // }> {
  //   const health = await this.checkHealth();
  //   const services = Object.keys(health.services).filter(
  //     (service) =>
  //       health.services[service as keyof typeof health.services].status ===
  //       'healthy',
  //   );

  //   return {
  //     status: health.status,
  //     timestamp: health.timestamp,
  //     services,
  //   };
  // }
}
