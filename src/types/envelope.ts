/** Backend response envelopes (api-spec.md). */

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message: string;
  meta: Record<string, unknown>;
}

export interface ErrorDetail {
  field: string;
  message: string;
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details: ErrorDetail[] };
}

export interface PageMeta {
  page: number;
  page_size: number;
  total: number;
}

export interface Paginated<T> {
  items: T[];
  meta: PageMeta;
}

export interface PageParams {
  page?: number;
  page_size?: number;
  sort?: string;
}
