import { describe, expect, it } from "vitest";
import { useAuthStore } from "@/store/auth-store";

describe("auth session storage", () => {
  it("survives a browser restart and follows a logout in another tab", async () => {
    useAuthStore.getState().setSession("tok", 3600);
    expect(localStorage.getItem("auth")).toContain("tok");

    localStorage.setItem("auth", JSON.stringify({ state: { token: null }, version: 0 }));
    window.dispatchEvent(new StorageEvent("storage", { key: "auth" }));
    await Promise.resolve();
    expect(useAuthStore.getState().token).toBeNull();
  });
});
