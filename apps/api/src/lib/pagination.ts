import type { PaginationQuery } from "@vibe-kit/shared";

export type PageRequest = {
  limit: number;
  offset: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: PaginationQuery & { total: number };
};

export function toPageRequest({ page, limit }: PaginationQuery): PageRequest {
  return { limit, offset: (page - 1) * limit };
}

export function toPaginated<T>(items: T[], total: number, query: PaginationQuery): Paginated<T> {
  return {
    items,
    pagination: { page: query.page, limit: query.limit, total },
  };
}
