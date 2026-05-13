export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "http://localhost:4000";

type LoginResponse = {
  accessToken: string;
  user: AuthUser;
};

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "PUSAT" | "CABANG";
  status: "ACTIVE" | "INACTIVE";
  branchId?: string | null;
  branch?: {
    id: string;
    code: string;
    name: string;
    phone?: string | null;
    address?: string | null;
    status: "ACTIVE" | "INACTIVE";
  } | null;
  createdAt?: string;
  updatedAt?: string;
};

export async function loginRequest(email: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | LoginResponse
    | { message?: string | string[] }
    | null;

  if (!response.ok) {
    throw new Error(getApiErrorMessage(payload));
  }

  return payload as LoginResponse;
}

export async function apiRequest(
  path: string,
  token: string,
  init: RequestInit = {},
) {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);

  return fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });
}

export function getApiErrorMessage(payload: unknown) {
  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    typeof payload.message === "string"
  ) {
    return payload.message;
  }

  if (
    payload &&
    typeof payload === "object" &&
    "message" in payload &&
    Array.isArray(payload.message)
  ) {
    return payload.message.join(", ");
  }

  return "Request gagal. Coba lagi.";
}
