/** Session lifecycle: login, current user, logout. */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { authApi } from "@/features/auth/api";
import { queryKeys } from "@/lib/query-keys";
import { useAuthStore } from "@/store/auth-store";

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const setUser = useAuthStore((s) => s.setUser);
  return useMutation({
    mutationFn: async (body: { username: string; password: string }) => {
      const token = await authApi.login(body);
      setSession(token.access_token, token.expires_in);
      setUser(await authApi.me());
    },
  });
}

export function useMe() {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: ({ signal }) => authApi.me(signal),
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });
}

/** Ends the session locally even if the backend call fails (the token expires anyway). */
export function useLogout() {
  const clear = useAuthStore((s) => s.clear);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      clear();
      queryClient.clear();
      void navigate("/login", { replace: true });
    },
  });
}
