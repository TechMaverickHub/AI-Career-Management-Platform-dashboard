/** auth endpoints. */
import { apiGet, apiSend } from "@/lib/api-client";
import type { SessionUser } from "@/store/auth-store";

export interface LoginResponse {
  access_token: string;
  token_type: "bearer";
  expires_in: number;
}

export const authApi = {
  login: (body: { username: string; password: string }) =>
    apiSend<LoginResponse>("post", "/auth/login", body),
  me: (signal?: AbortSignal) => apiGet<SessionUser>("/auth/me", undefined, signal),
  logout: () => apiSend<null>("post", "/auth/logout"),
  changePassword: (body: { current_password: string; new_password: string }) =>
    apiSend<null>("post", "/auth/change-password", body),
};
