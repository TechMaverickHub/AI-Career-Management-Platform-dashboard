/** auth endpoints. */
import { apiGet, apiSend } from "@/lib/api-client";
import type { Schema } from "@/types/api";

export type LoginResponse = Schema<"TokenResponse">;
export type CurrentUser = Schema<"UserResponse">;

export const authApi = {
  login: (body: Schema<"LoginRequest">) => apiSend<LoginResponse>("post", "/auth/login", body),
  me: (signal?: AbortSignal) => apiGet<CurrentUser>("/auth/me", undefined, signal),
  logout: () => apiSend<null>("post", "/auth/logout"),
  changePassword: (body: Schema<"ChangePasswordRequest">) =>
    apiSend<null>("post", "/auth/change-password", body),
};
