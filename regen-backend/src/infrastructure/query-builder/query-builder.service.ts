import { Injectable } from '@nestjs/common';
import * as dayjs from 'dayjs';
import * as utc from 'dayjs/plugin/utc';
import {
  booleanFilterSchema,
  dateFilterSchema,
  FilterCondition,
  FilterDataType,
  numberFilterSchema,
  PrismAvailableQueryArgs,
  QueryBuilderConfig,
  QueryFilter,
  QueryParams,
  stringFilterSchema,
} from './query-builder.type';

dayjs.extend(utc);

@Injectable()
export class QueryBuilderService {
  private resources = new Map<string, QueryBuilderConfig>();

  registerResource(name: string, config: QueryBuilderConfig): void {
    this.resources.set(name, config);
  }

  getResource(name: string) {
    return this.resources.get(name);
  }

  hasResource(name: string) {
    this.resources.has(name);
  }

  private getFilterConditionSchema(resourceType: FilterDataType) {
    switch (resourceType) {
      case 'string':
        return stringFilterSchema;
      case 'number':
        return numberFilterSchema;
      case 'boolean':
        return booleanFilterSchema;
      case 'date':
        return dateFilterSchema;

      default:
        throw Error(`Invalid filed type ${resourceType as string}`);
    }
  }

  query(resourceName: string, query: QueryParams) {
    const prismaQuery: PrismAvailableQueryArgs = {};

    if (query.where && Object.keys(query.where).length > 0) {
      prismaQuery.where = this.buildWhereClause(resourceName, query.where);
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';

    if (sortBy) {
      console.log('sortBy', sortBy);
      prismaQuery.orderBy =
        sortBy === 'id'
          ? { id: 'desc' }
          : [{ [sortBy]: sortOrder }, { id: 'desc' }];
    }

    if (query.page && query.limit) {
      prismaQuery.skip = (query.page - 1) * query.limit;
      prismaQuery.take = Math.min(query.limit, 20);
    }

    return prismaQuery;
  }

  private buildWhereClause(
    resourceName: string,
    filters: QueryParams['where'],
  ) {
    const conditions: FilterCondition[] = [];
    if (!filters) {
      return undefined;
    }

    Object.entries(filters).forEach(([resourceField, filter]) => {
      const condition = this.buildFilterCondition(
        resourceName,
        resourceField,
        filter,
      );
      conditions.push(condition);
    });

    return conditions.length === 1 ? conditions[0] : { AND: conditions };
  }

  private buildFilterCondition(
    resourceName: string,
    field: string,
    filter: QueryFilter,
  ) {
    const resource = this.getResource(resourceName);
    if (!resource) {
      throw Error(`Resource ${resourceName} not registered`);
    }

    const allowedField = resource?.fields?.[field];
    if (!allowedField) {
      throw Error(`Field ${field} not registered for filtering`);
    }

    const schema = this.getFilterConditionSchema(allowedField.type);
    const validData = schema.parse(filter);

    const typedFilter = Object.entries(validData).reduce<
      Record<string, string | number | boolean | Date | null>
    >((acc, [operator, rawValue]) => {
      if (rawValue === null) {
        acc[operator] = null;
      } else {
        acc[operator] =
          allowedField.type === 'date'
            ? dayjs.utc(rawValue as string).toDate()
            : rawValue;
      }
      return acc;
    }, {});

    const condition: FilterCondition = {
      [field]: typedFilter,
    };

    return condition;
  }
}
