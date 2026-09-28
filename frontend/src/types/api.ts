export interface ApiResponse<T = any> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginationMeta {
  total: number;
  page?: number;
  limit?: number;
  totalPages?: number;
}

export interface ApiPaginatedResponse<T = any> extends ApiResponse<T[]> {
  meta: PaginationMeta;
}

export type FilterStatus = 'all' | 'active' | 'inactive' | 'assigned' | 'unassigned';
