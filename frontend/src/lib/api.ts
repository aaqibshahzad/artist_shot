import type { FieldErrors, User, UserInput } from "@/types/user";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/+$/, "");

/**
 * An error returned by the API (or a network failure, with status 0).
 * For 422 responses, fieldErrors holds the server's message for each invalid field.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(message: string, status: number, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
}

async function request<T>(path: string, { method = "GET", body, signal }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    // A cancelled request is not an error for the user; let the caller ignore it.
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiError("Cannot reach the server. Please check that the API is running.", 0);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw toApiError(response.status, data);
  }

  return data as T;
}

/** Converts CodeIgniter's error body { status, error, messages } into an ApiError. */
function toApiError(status: number, data: unknown): ApiError {
  const messages =
    data !== null && typeof data === "object" && "messages" in data
      ? (data as { messages: unknown }).messages
      : null;

  if (status === 422 && messages !== null && typeof messages === "object") {
    return new ApiError("Please fix the highlighted fields.", status, messages as FieldErrors);
  }

  if (messages !== null && typeof messages === "object" && "error" in messages) {
    return new ApiError(String((messages as { error: unknown }).error), status);
  }

  if (status === 404) {
    return new ApiError("This user no longer exists.", status);
  }

  return new ApiError(`Something went wrong (error ${status}). Please try again.`, status);
}

export const usersApi = {
  list: (signal?: AbortSignal) => request<User[]>("/users", { signal }),

  get: (id: number, signal?: AbortSignal) => request<User>(`/users/${id}`, { signal }),

  create: (input: UserInput) => request<User>("/users", { method: "POST", body: input }),

  update: (id: number, input: UserInput) => request<User>(`/users/${id}`, { method: "PUT", body: input }),

  remove: (id: number) => request<void>(`/users/${id}`, { method: "DELETE" }),
};
