import { describe, it, expect, beforeEach, vi } from "vitest";
import api from "./axios";

describe("axios client", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("enables withCredentials for HttpOnly cookie auth", () => {
    expect(api.defaults.withCredentials).toBe(true);
  });

  it("does not attach plaintext JWT from localStorage", async () => {
    localStorage.setItem("token", "should-not-be-sent");
    const handler = api.interceptors.request.handlers[0];
    const config = await handler.fulfilled({ headers: {} });
    expect(config.headers.Authorization).toBeUndefined();
  });

  it("strips Content-Type header for FormData uploads", async () => {
    const fd = new FormData();
    fd.append("file", "test");
    const deleteFn = vi.fn();
    const handler = api.interceptors.request.handlers[0];
    const config = await handler.fulfilled({
      data: fd,
      headers: {
        "Content-Type": "application/json",
        "content-type": "application/json",
        delete: deleteFn,
      },
    });
    expect(config.headers["Content-Type"]).toBeUndefined();
    expect(config.headers["content-type"]).toBeUndefined();
    expect(deleteFn).toHaveBeenCalledWith("Content-Type");
    expect(deleteFn).toHaveBeenCalledWith("content-type");
  });

  it("passes through successful responses and rejects non-401 errors", async () => {
    const resHandler = api.interceptors.response.handlers[0];
    const ok = { status: 200, data: "ok" };
    expect(resHandler.fulfilled(ok)).toBe(ok);

    await expect(
      resHandler.rejected({ response: { status: 500 }, config: { url: "/owner/shop" } })
    ).rejects.toBeDefined();
  });

  it("clears session metadata and rejects when refresh fails on 401", async () => {
    localStorage.setItem("role", "CLIENT");
    localStorage.setItem("email", "a@b.com");
    const resHandler = api.interceptors.response.handlers[0];
    // The refresh call fails right away, so the test does not depend on the real server
    vi.spyOn(api, "post").mockRejectedValue(new Error("refresh failed"));

    await expect(
      resHandler.rejected({
        response: { status: 401 },
        config: { url: "/owner/shop" },
      })
    ).rejects.toBeDefined();

    expect(localStorage.getItem("role")).toBeNull();
    expect(localStorage.getItem("email")).toBeNull();
  });
});
