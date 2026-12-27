import { fetch as expoFetch } from "expo/fetch";
import Constants from "expo-constants";

const config = Constants.expoConfig?.extra;
const configuredBaseUrl = config?.apiBaseUrl ?? process.env.EXPO_PUBLIC_API_BASE_URL;
export const apiBaseUrl = typeof configuredBaseUrl === "string" ? configuredBaseUrl.trim().replace(/\/+$/, "") : "";
export const useMock = typeof config?.useMock === "boolean"
  ? config.useMock
  // Tanpa konfigurasi, hanya build pengembangan yang boleh memakai data demo.
  : process.env.EXPO_PUBLIC_USE_MOCK === "true" || (__DEV__ && process.env.EXPO_PUBLIC_USE_MOCK !== "false");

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

/**
 * Permintaan tidak sampai atau tidak dijawab. Sengaja bukan `ApiError`: alur Pindai QR memakai perbedaannya
 * untuk menganggap hasil pembayaran belum pasti, bukan gagal.
 */
export class NetworkError extends Error {
  constructor(cause?: unknown) {
    super("Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.", { cause });
    this.name = "NetworkError";
  }
}

type RequestOptions = {
  method?: string;
  body?: object;
  token?: string;
  form?: FormData;
  accept?: string;
  signal?: AbortSignal;
};

async function request(path: string, options: RequestOptions) {
  // TODO(BE): isi URL lingkungan backend melalui EXPO_PUBLIC_API_BASE_URL.
  if (!apiBaseUrl) throw new Error("URL API belum dikonfigurasi.");

  const headers: Record<string, string> = { Accept: options.accept ?? "application/json" };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body) headers["Content-Type"] = "application/json";
  const send = options.form ? expoFetch : fetch;
  const response = await send(`${apiBaseUrl}${path}`, {
    method: options.method,
    headers,
    body: options.form ?? (options.body ? JSON.stringify(options.body) : undefined),
    signal: options.signal,
  }).catch((failure: unknown) => {
    if (options.signal?.aborted || (failure instanceof Error && failure.name === "AbortError")) throw failure;
    // Pesan asli memuat nama server dan berbahasa Inggris; simpan sebagai `cause` saja.
    throw new NetworkError(failure);
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => undefined);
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
  return response;
}

export async function binary(path: string, token: string, accept: string) {
  const response = await request(path, { token, accept });
  if (!response.headers.get("Content-Type")?.toLowerCase().startsWith(accept)) throw new Error("Format berkas tidak sesuai.");
  return new Uint8Array(await response.arrayBuffer());
}

export async function http<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await request(path, options);
  const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);
  if (response.status !== 204 && payload === undefined) throw new Error("Respons API tidak valid.");
  return payload as T;
}

export async function data<T>(path: string, options?: Parameters<typeof http>[1]): Promise<T> {
  const result = (await http<{ data: T }>(path, options))?.data;
  if (result === undefined) throw new Error("Data respons API tidak tersedia.");
  return result;
}
