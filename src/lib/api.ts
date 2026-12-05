import { ApiError } from "./errors";
import { localApi } from "./offlineApi";

export { ApiError };

const OFFLINE = import.meta.env.VITE_OFFLINE === "true";

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  if (OFFLINE) {
    return localApi<T>(path, init);
  }

  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(path, {
      credentials: "include",
      cache: "no-store",
      ...init,
      headers,
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server.", 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      (data as { error?: string }).error ?? "Terjadi kesalahan, coba lagi.",
      response.status,
    );
  }

  return data as T;
}
