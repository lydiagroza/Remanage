import { Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import * as dayjs from 'dayjs';
import { PrismaService } from '../prisma/prisma.service';

// Define a more specific delegate type
export type PrismaDelegate<
  TModel,
  TCreateArgs,
  TUpdateArgs,
  TDeleteArgs,
  TWhereArgs,
  TOrderByArgs,
> = {
  findFirst: ({ where }: { where: TWhereArgs }) => Promise<TModel | null>;
  findMany: (args: {
    where?: TWhereArgs;
    skip?: number;
    take?: number;
    orderBy?: TOrderByArgs;
  }) => Promise<TModel[]>;
  create: (args: TCreateArgs) => Promise<TModel>;
  update: (args: TUpdateArgs) => Promise<TModel>;
  delete: (args: TDeleteArgs) => Promise<TModel>;
  count: ({ where }: { where?: TWhereArgs }) => Promise<number>;
};

export class BaseRepository<
  TModel,
  TDelegate extends PrismaDelegate<
    TModel,
    TCreateArgs,
    TUpdateArgs,
    TDeleteArgs,
    TWhereArgs,
    TOrderByArgs
  >,
  TModelName extends keyof PrismaClient,
  TCreateArgs,
  TUpdateArgs,
  TDeleteArgs,
  TWhereArgs,
  TOrderByArgs,
> {
  readonly prisma: PrismaService;
  protected modelName: TModelName;
  protected logger: Logger;

  constructor(modelName: TModelName, prisma: PrismaService, logger: Logger) {
    this.prisma = prisma;
    this.modelName = modelName;
    this.logger = logger;
  }

  private getDelegate(
    client: PrismaService | Prisma.TransactionClient,
  ): TDelegate {
    // Use type assertion with a more specific type
    return (client as PrismaService & Record<TModelName, TDelegate>)[
      this.modelName
    ] as TDelegate;
  }

  async create(
    args: TCreateArgs,
    tx?: Prisma.TransactionClient,
  ): Promise<TModel> {
    const delegate = this.getDelegate(tx || this.prisma);
    const start = dayjs();
    const result = await delegate.create(args);
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] create done: args=${JSON.stringify(args)}, result=${JSON.stringify(result)}, durationMs=${duration}`,
    );
    return result;
  }

  async findFirst(args: TWhereArgs): Promise<TModel | null> {
    const delegate = this.getDelegate(this.prisma);
    const start = dayjs();
    const result = await delegate.findFirst({ where: args });
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] findFirst done: args=${JSON.stringify(args)}, result=${JSON.stringify(result)}, durationMs=${duration}`,
    );
    return result;
  }

  async findAll(options?: {
    where?: TWhereArgs;
    skip?: number;
    take?: number;
    orderBy?: TOrderByArgs;
  }): Promise<TModel[]> {
    const delegate = this.getDelegate(this.prisma);
    const start = dayjs();
    const result = await delegate.findMany({
      where: options?.where || ({} as TWhereArgs),
      skip: options?.skip,
      take: options?.take,
      orderBy: options?.orderBy,
    });
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] findAll done: args=${JSON.stringify(options)}, resultCount=${result.length}, durationMs=${duration}`,
    );
    return result;
  }

  async update(
    args: TUpdateArgs,
    tx?: Prisma.TransactionClient,
  ): Promise<TModel> {
    const delegate = this.getDelegate(tx || this.prisma);
    const start = dayjs();
    const result = await delegate.update(args);
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] update done: args=${JSON.stringify(args)}, result=${JSON.stringify(result)}, durationMs=${duration}`,
    );
    return result;
  }

  async delete(
    args: TDeleteArgs,
    tx?: Prisma.TransactionClient,
  ): Promise<TModel> {
    const delegate = this.getDelegate(tx || this.prisma);
    const start = dayjs();
    const result = await delegate.delete(args);
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] delete done: args=${JSON.stringify(args)}, result=${JSON.stringify(result)}, durationMs=${duration}`,
    );
    return result;
  }

  async count(where?: TWhereArgs): Promise<number> {
    const delegate = this.getDelegate(this.prisma);
    const start = dayjs();
    const result = await delegate.count({ where: where || ({} as TWhereArgs) });
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] count done: args=${JSON.stringify(where)}, result=${result}, durationMs=${duration}`,
    );

    return result;
  }

  async transaction<R>(
    fn: (tx: Prisma.TransactionClient) => Promise<R>,
  ): Promise<R> {
    const start = dayjs();
    const result = await this.prisma.$transaction(fn);
    const duration = dayjs().diff(start, 'millisecond');
    this.logger.log(
      `[${String(this.modelName)}] transaction done, durationMs=${duration}`,
    );
    return result;
  }
}
