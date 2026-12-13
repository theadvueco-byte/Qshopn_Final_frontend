import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import api from "@/lib/axios";
import { CACHE_MS, clearRequestCache, isCacheable } from "@/lib/requestCache";
import { areaOf } from "@/lib/prefetchPages";

// a pretend server: counts the requests that really go out
let sent;
let answer;
beforeEach(() => {
  clearRequestCache();
  sent = [];
  answer = (config) => ({ data: { list: [sent.length] }, status: 200, statusText: "OK", headers: {}, config });
  api.defaults.adapter = async (config) => {
    sent.push(`${config.method} ${config.url}`);
    return answer(config);
  };
});
afterEach(() => vi.useRealTimers());

describe("request memory - faster back and next", () => {
  it("answers the same owner or admin read from memory the second time", async () => {
    const first = await api.get("/admin/shops");
    const second = await api.get("/admin/shops");
    expect(sent).toHaveLength(1);
    expect(second.data).toEqual(first.data);
  });

  it("gives every page its own copy of the data", async () => {
    const first = await api.get("/admin/shops");
    first.data.list.push("changed on screen");
    expect((await api.get("/admin/shops")).data.list).toHaveLength(1);
  });

  it("sends one request when two parts of a page ask at the same time", async () => {
    await Promise.all([api.get("/owner/shop"), api.get("/owner/shop")]);
    expect(sent).toHaveLength(1);
  });

  it("asks again after 30 seconds", async () => {
    vi.useFakeTimers();
    await api.get("/admin/orders");
    vi.setSystemTime(Date.now() + CACHE_MS + 1);
    await api.get("/admin/orders");
    expect(sent).toHaveLength(2);
  });

  it.each(["post", "put", "patch", "delete"])("forgets everything after a %s, so changes show at once", async (method) => {
    await api.get("/admin/shops");
    await api[method]("/admin/shops/1");
    await api.get("/admin/shops");
    expect(sent.filter((s) => s === "get /admin/shops")).toHaveLength(2);
  });

  it("keeps different questions apart", async () => {
    await api.get("/owner/subscription", { params: { shopId: 1 } });
    await api.get("/owner/subscription", { params: { shopId: 2 } });
    expect(sent).toHaveLength(2);
  });

  it("does not remember a failed request", async () => {
    answer = () => {
      throw new Error("down");
    };
    await expect(api.get("/admin/shops")).rejects.toThrow("down");
    await expect(api.get("/admin/shops")).rejects.toThrow("down");
    expect(sent).toHaveLength(2);
  });

  it.each(["/auth/me", "/health", "/admin/notifications", "/owner/notifications", "/api/public/TNE0CM", "/shop/onboarding/status"])(
    "never remembers %s",
    (url) => expect(isCacheable({ method: "get", url })).toBe(false)
  );
});

describe("loading page files ahead of time", () => {
  it("knows which area each address belongs to", () => {
    expect(areaOf("/owner/home")).toBe("owner");
    expect(areaOf("/dashboard/orders")).toBe("owner");
    expect(areaOf("/admin/shops")).toBe("admin");
    expect(areaOf("/")).toBe("visitor");
    expect(areaOf("/admin/login")).toBeNull();
    expect(areaOf("/TNE0CM")).toBeNull();
  });
});
