export const THROTTLE_CONFIG = {
  default: { limit: 20, ttl: 60000 }, // 60 requests per minute
} as const;
