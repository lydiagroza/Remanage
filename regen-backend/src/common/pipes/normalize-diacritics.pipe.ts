import { ArgumentMetadata, Injectable, PipeTransform } from '@nestjs/common';
export function normalizeDiacritics(val: string) {
  return val.normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * Pipe that normalizes diacritics (accents) on all string values in the payload.
 * - Single string → normalized string
 * - Object → recursively normalizes every string value (keys unchanged)
 * - Array → recursively normalizes each element
 * - Other values → returned unchanged
 */
@Injectable()
export class NormalizeDiacriticsPipe implements PipeTransform {
  transform(value: unknown, _metadata: ArgumentMetadata): unknown {
    return this.normalizeValue(value);
  }

  private normalizeValue(value: unknown): unknown {
    if (value == null) {
      return value;
    }

    if (typeof value === 'string') {
      return normalizeDiacritics(value) ?? value;
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.normalizeValue(item));
    }

    if (typeof value === 'object' && value.constructor === Object) {
      const out: Record<string, unknown> = {};
      for (const [key, val] of Object.entries(value)) {
        out[key] = this.normalizeValue(val);
      }
      return out;
    }

    return value;
  }
}
