import type { ParkingLot } from "./types";

const BASE_URL = `${import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"}/api/v1`;

// Carries the HTTP status alongside the message so callers can distinguish
// "expired Google ID token, please sign in again" (401) from other failures.
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// Server errors come back as {"detail": "..."} (our handlers) or, for request
// validation failures, {"detail": [{msg: "...", ...}, ...]} (FastAPI/Pydantic
// default). Either way we want just the human-readable sentence(s), not the
// raw JSON envelope, in messages shown to the user.
async function extractErrorMessage(response: Response): Promise<string> {
  const body = await response.text();
  try {
    const detail = JSON.parse(body).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail.map((e: { msg?: string }) => e.msg).filter(Boolean);
      if (messages.length > 0) return messages.join(" / ");
    }
  } catch {
    // Body wasn't JSON — fall through to a generic message below.
  }
  return body || `エラーが発生しました（${response.status}）`;
}

// No endpoint manager calls ever returns 204 (unlike admin-web's DELETE
// endpoints) — both listParkingLots and adjustParkingLot always get a body
// back, so there's no 204-handling branch here.
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new ApiError(await extractErrorMessage(response), response.status);
  }
  return response.json() as Promise<T>;
}

export const api = {
  listParkingLots: () => request<ParkingLot[]>("/parking-lots"),

  // General-user operation: no session of ours — the caller's Google ID token
  // (from Sign In With Google) is sent as-is and re-verified by the server on
  // every call (see services/api README's "一般ユーザー認証" section).
  adjustParkingLot: (lotId: number, input: { delta: number; note?: string }, idToken: string) =>
    request<ParkingLot>(`/parking-lots/${lotId}/adjust`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify(input),
    }),
};
