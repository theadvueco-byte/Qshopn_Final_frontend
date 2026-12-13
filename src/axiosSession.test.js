import { describe, it, expect, beforeEach, vi } from "vitest";
import axios, { AxiosError } from "axios";
import api from "@/lib/axios";

/**
 * Drives the real axios instance with a fake network (adapter) so the refresh-on-401 rules are tested end to end.
 */
let calls;
let script;
const ok = (config, data = {}) => Promise.resolve({ data, status: 200, statusText: "OK", headers: {}, config });
const fail = (config, status) =>
  Promise.reject(new AxiosError("fail", "ERR", config, null, { status, data: {}, statusText: "", headers: {}, config }));

beforeEach(() => {
  localStorage.clear();
  calls = [];
  script = () => ok({});
  api.defaults.adapter = (config) => {
    calls.push(`${config.method?.toUpperCase()} ${config.url}`);
    return script(config, calls.length);
  };
  window.history.pushState({}, "", "/");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("axios session handling", () => {
  it("is aimed at the server and sends cookies", () => {
    // https for the live server, or whatever the developer set in .env (VITE_API_URL, e.g. http://localhost:8080)
    expect(api.defaults.baseURL).toMatch(import.meta.env.VITE_API_URL ? /^https?:\/\// : /^https:\/\//);
    expect(api.defaults.withCredentials).toBe(true);
  });

  it("does not try to refresh after a failed login (401 on /auth/login)", async () => {
    script = (c) => fail(c, 401);
    await expect(api.post("/auth/login", {})).rejects.toBeDefined();
    expect(calls).toEqual(["POST /auth/login"]);
  });

  it("does not try to refresh after a failed admin login", async () => {
    script = (c) => fail(c, 401);
    await expect(api.post("/auth/admin/login", {})).rejects.toBeDefined();
    expect(calls).toEqual(["POST /auth/admin/login"]);
  });

  it("does not loop when the refresh call itself returns 401", async () => {
    script = (c) => fail(c, 401);
    localStorage.setItem("role", "CLIENT");
    await expect(api.get("/owner/shop")).rejects.toBeDefined();
    expect(calls).toEqual(["GET /owner/shop", "POST /auth/refresh"]);
  });

  it("refreshes once after a 401, then repeats the original request and returns its result", async () => {
    script = (c, n) => {
      if (c.url === "/owner/shop" && n === 1) return fail(c, 401);
      if (c.url === "/auth/refresh") return ok(c);
      return ok(c, { name: "Green Mart" });
    };
    const res = await api.get("/owner/shop");
    expect(res.data).toEqual({ name: "Green Mart" });
    expect(calls).toEqual(["GET /owner/shop", "POST /auth/refresh", "GET /owner/shop"]);
  });

  it("many requests failing together share ONE refresh call", async () => {
    let first = 0;
    script = (c) => {
      if (c.url === "/auth/refresh") return new Promise((r) => setTimeout(() => r({ data: {}, status: 200, statusText: "OK", headers: {}, config: c }), 20));
      if (first < 3) {
        first++;
        return fail(c, 401);
      }
      return ok(c);
    };
    await Promise.all([api.get("/a"), api.get("/b"), api.get("/c")]);
    expect(calls.filter((c) => c === "POST /auth/refresh")).toHaveLength(1);
    expect(calls.filter((c) => c.startsWith("GET"))).toHaveLength(6);
  });

  it("gives up if the repeated request fails with 401 again (only one retry)", async () => {
    script = (c) => (c.url === "/auth/refresh" ? ok(c) : fail(c, 401));
    await expect(api.get("/owner/shop")).rejects.toBeDefined();
    expect(calls).toEqual(["GET /owner/shop", "POST /auth/refresh", "GET /owner/shop"]);
  });

  it("clears the saved role, email, name and token when the refresh fails", async () => {
    ["role", "email", "fullName", "token"].forEach((k) => localStorage.setItem(k, "x"));
    localStorage.setItem("lang", "ta");
    script = (c) => fail(c, 401);
    await expect(api.get("/owner/shop")).rejects.toBeDefined();
    ["role", "email", "fullName", "token"].forEach((k) => expect(localStorage.getItem(k)).toBeNull());
    expect(localStorage.getItem("lang")).toBe("ta");
  });

  it("passes other errors (403, 404, 500) straight through without refreshing", async () => {
    for (const status of [403, 404, 500]) {
      calls.length = 0;
      script = (c) => fail(c, status);
      await expect(api.get("/x")).rejects.toMatchObject({ response: { status } });
      expect(calls).toEqual(["GET /x"]);
    }
  });

  it("removes the Content-Type for uploads so the browser adds the boundary", async () => {
    let seen;
    script = (c) => {
      seen = c.headers.get ? c.headers.get("Content-Type") : c.headers["Content-Type"];
      return ok(c);
    };
    const fd = new FormData();
    fd.append("a", "b");
    await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
    expect(seen).not.toBe("multipart/form-data");
  });

  // OBSERVATION: after a failed refresh the page moves to /login (or /admin/login on admin pages) by setting
  // window.location. This needs a real browser to see, so it is checked by hand.
  it("rejects with the error when the session cannot be renewed", async () => {
    script = (c) => fail(c, 401);
    await expect(api.get("/owner/shop")).rejects.toMatchObject({ response: { status: 401 } });
  });
});
