import { http as mswHttp, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { apiGet, apiList, apiSendFull, setUnauthorizedHandler } from "@/lib/api-client";
import { ApiError } from "@/lib/errors";
import { api, fail, ok } from "@/mocks/handlers";
import { useAuthStore } from "@/store/auth-store";
import { useNetworkStore } from "@/store/network-store";
import { server } from "@/test/server";

describe("api client", () => {
  it("unwraps the envelope and sends the bearer token", async () => {
    let auth: string | null = null;
    server.use(
      mswHttp.get(api("/probe"), ({ request }) => {
        auth = request.headers.get("authorization");
        return ok({ value: 1 });
      }),
    );
    useAuthStore.getState().setSession("tok-123", 3600);
    await expect(apiGet<{ value: number }>("/probe")).resolves.toEqual({ value: 1 });
    expect(auth).toBe("Bearer tok-123");
  });

  it("returns items and page meta for lists", async () => {
    server.use(mswHttp.get(api("/items"), () => ok([1, 2], { page: 1, page_size: 20, total: 2 })));
    await expect(apiList<number>("/items")).resolves.toEqual({
      items: [1, 2],
      meta: { page: 1, page_size: 20, total: 2 },
    });
  });

  it("drops empty query params", async () => {
    let search = "";
    server.use(
      mswHttp.get(api("/items"), ({ request }) => {
        search = new URL(request.url).search;
        return ok([], { page: 1, page_size: 20, total: 0 });
      }),
    );
    await apiList("/items", { status: "", q: "py", page: 1, x: undefined });
    expect(search).toBe("?q=py&page=1");
  });

  it("maps a failure envelope to ApiError with request id", async () => {
    server.use(
      mswHttp.get(api("/bad"), () =>
        fail(422, "VALIDATION_ERROR", "Invalid", [{ field: "body.name", message: "Required" }]),
      ),
    );
    const error = await apiGet("/bad").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "VALIDATION_ERROR",
      status: 422,
      requestId: "req-test",
      details: [{ field: "body.name", message: "Required" }],
    });
  });

  it("reads Retry-After on rate limits", async () => {
    server.use(
      mswHttp.post(api("/auth/login"), () =>
        HttpResponse.json(
          { success: false, error: { code: "RATE_LIMITED", message: "Too many", details: [] } },
          { status: 429, headers: { "Retry-After": "120" } },
        ),
      ),
    );
    const error = await apiSendFull("post", "/auth/login", {}).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "RATE_LIMITED", retryAfter: 120 });
  });

  it("calls the unauthorized handler on NOT_AUTHENTICATED", async () => {
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    server.use(mswHttp.get(api("/me"), () => fail(401, "NOT_AUTHENTICATED", "Expired")));
    await apiGet("/me").catch(() => undefined);
    expect(handler).toHaveBeenCalledOnce();
    setUnauthorizedHandler(() => undefined);
  });

  it("marks the API unreachable on network errors", async () => {
    server.use(mswHttp.get(api("/down"), () => HttpResponse.error()));
    const error = await apiGet("/down").catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "NETWORK_ERROR" });
    expect(useNetworkStore.getState().apiReachable).toBe(false);
  });

  it("refuses absolute URLs so the token never leaves the API host", async () => {
    useAuthStore.getState().setSession("tok-123", 3600);
    const error = await apiGet("https://evil.example/steal").catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "INVALID_URL" });
  });

  it("returns meta from mutations", async () => {
    server.use(mswHttp.put(api("/career-profile"), () => ok({ id: "p" }, { snapshot_version: 4 })));
    await expect(apiSendFull("put", "/career-profile", {})).resolves.toEqual({
      data: { id: "p" },
      meta: { snapshot_version: 4 },
    });
  });
});
