import { fetch as expoFetch } from "expo/fetch";
import Constants from "expo-constants";

const config = Constants.expoConfig?.extra;
export const useMock = typeof config?.useMock === "boolean"
  ? config.useMock
  : process.env.EXPO_PUBLIC_USE_MOCK !== "false";

export type FieldError = { field: string; code: string; message: string };

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly details?: FieldError[],
    public readonly requestId?: string,
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function http<T>(path: string, options: {
  method?: string;
  body?: object;
  token?: string;
  form?: FormData;
} = {}): Promise<T> {
  const base = config?.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL;
  // TODO(BE): isi URL lingkungan backend melalui EXPO_PUBLIC_API_BASE_URL.
  if (typeof base !== "string" || !base.trim()) throw new Error("URL API belum dikonfigurasi.");

  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body) headers["Content-Type"] = "application/json";
  const send = options.form ? expoFetch : fetch;
  const response = await send(`${base.trim().replace(/\/+$/, "")}${path}`, {
    method: options.method,
    headers,
    body: options.form ?? (options.body ? JSON.stringify(options.body) : undefined),
  });
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (!response.ok) {
    const error = payload?.error;
    const retryAfter = response.headers.get("Retry-After");
    throw new ApiError(
      response.status,
      error?.message ?? `Permintaan gagal (HTTP ${response.status}).`,
      error?.code,
      error?.details,
      error?.requestId ?? response.headers.get("X-Request-Id") ?? undefined,
      retryAfter && /^\d+$/.test(retryAfter) ? Number(retryAfter) : undefined,
    );
  }
  if (response.status !== 204 && payload === undefined) throw new Error("Respons API tidak valid.");
  return payload as T;
}

export async function data<T>(path: string, options?: Parameters<typeof http>[1]): Promise<T> {
  const result = (await http<{ data: T }>(path, options))?.data;
  if (result === undefined) throw new Error("Data respons API tidak tersedia.");
  return result;
}
