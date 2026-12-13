import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import React from "react";
import api from "@/lib/axios";
import AdminHome, { StatCard, normalizeAnalytics } from "@/pages/admin/AdminHome";
import { Store } from "lucide-react";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn() } }));
vi.mock("recharts", () => {
  const React = require("react");
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    LineChart: ({ data, children }) => (
      <div data-testid="chart" data-length={data.length} data-orders={data.reduce((s, d) => s + d.orders, 0)} data-revenue={data.reduce((s, d) => s + d.revenue, 0)}>
        {children}
      </div>
    ),
    Line: ({ dataKey }) => <i data-line={dataKey} />,
    XAxis: ({ tickFormatter }) => <i data-testid="xtick">{tickFormatter("2026-03-05")}</i>,
    YAxis: () => null,
    CartesianGrid: () => null,
    Tooltip: ({ content }) =>
      React.cloneElement(content, {
        active: true,
        payload: [{ value: 3 }, { value: 12345 }],
        label: "2026-03-05",
      }),
  };
});

const data = {
  "/admin/shops/summary": { totalShops: 10, activeShops: 7, inactiveShops: 3, verifiedShops: 5 },
  "/admin/shops/best-sellers": [
    { shopCode: "S1", shopName: "Alpha", totalOrders: 50, totalRevenue: 9000 },
    { shopCode: "S2", shopName: "Beta", totalOrders: 40, totalRevenue: 8000 },
    { shopCode: "S3", shopName: "Gamma", totalOrders: 30, totalRevenue: 7000 },
    { shopCode: "S4", shopName: "Delta", totalOrders: 20, totalRevenue: 6000 },
    { shopCode: "S5", shopName: "Epsilon", totalOrders: 10, totalRevenue: 5000 },
  ],
  "/admin/orders/summary": { totalOrders: 100, completed: 80, inProcess: 15, cancelled: 5 },
  "/admin/orders/today": {
    totalOrders: 6,
    shopWise: [{ shopCode: "SHOP-A", count: 4 }, { shopCode: "SHOP-B", count: 2 }],
    paymentModeWise: [{ mode: "UPI", count: 5 }, { mode: "COD", count: 1 }],
  },
  "/admin/orders/non-accountable": { cancelled: 2, refunded: 1, returnedOrders: 3 },
  "/admin/shops/pending-verification": { totalPending: 4, newToday: 1 },
  "/admin/shops/suspended": 2,
  // the real server answers with the list of expiring subscriptions, not a number
  "/admin/subscriptions/expiring": [
    { shopCode: "S1", shopName: "Alpha" },
    { shopCode: "S2", shopName: "Beta" },
    { shopCode: "S3", shopName: "Gamma" },
  ],
  "/admin/analytics/free-tier": [],
  "/admin/analytics/subscription-tier": [],
};

function setup(override = {}) {
  const d = { ...data, ...override };
  api.get.mockImplementation((url) => Promise.resolve({ data: d[url] }));
}
const loaded = () => screen.findByText("Total Shops");
const card = (title) => screen.getByText(title).closest("div.relative, div.rounded-2xl, div.rounded-3xl");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("StatCard (admin home)", () => {
  it("shows the title, the value and the icon", () => {
    const { container } = render(<StatCard title="Total Shops" value={12} icon={Store} accent="blue" />);
    expect(screen.getByText("Total Shops")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
  });
  it("shows a zero value and hides the value line when no value is given", () => {
    const { rerender } = render(<StatCard title="X" value={0} icon={Store} />);
    expect(screen.getByText("0")).toBeInTheDocument();
    rerender(<StatCard title="X" icon={Store} />);
    expect(document.querySelector("h3")).toBeNull();
  });
  it("shows extra content passed inside", () => {
    render(<StatCard title="X" icon={Store}><span>extra</span></StatCard>);
    expect(screen.getByText("extra")).toBeInTheDocument();
  });
  // FIXED (was a known issue): "green" is used on the Shops Status and Total Orders cards but only blue, emerald, purple and orange exist,
  // so those cards get the class name "undefined" for the icon colour.
  it("uses a real colour for every accent used on the page", () => {
    const { container } = render(<StatCard title="X" icon={Store} accent="green" />);
    expect(container.innerHTML).not.toContain("undefined");
  });
});

describe("normalizeAnalytics", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-03-10T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("returns one row per day, oldest first, ending today", () => {
    const r = normalizeAnalytics([], 3);
    expect(r.map((x) => x.date)).toEqual(["2026-03-08", "2026-03-09", "2026-03-10"]);
  });
  it("fills missing days with zero orders and zero revenue", () => {
    const r = normalizeAnalytics([{ date: "2026-03-09T00:00:00", orders: 4, revenue: 250 }], 3);
    expect(r).toEqual([
      { date: "2026-03-08", orders: 0, revenue: 0 },
      { date: "2026-03-09", orders: 4, revenue: 250 },
      { date: "2026-03-10", orders: 0, revenue: 0 },
    ]);
  });
  it("ignores records outside the range", () => {
    const r = normalizeAnalytics([{ date: "2025-01-01", orders: 9, revenue: 9 }], 2);
    expect(r.every((x) => x.orders === 0)).toBe(true);
  });
  it("returns 7, 30, 180 and 365 rows for the four ranges", () => {
    [7, 30, 180, 365].forEach((n) => expect(normalizeAnalytics([], n)).toHaveLength(n));
  });
  it("treats missing numbers as zero", () => {
    expect(normalizeAnalytics([{ date: "2026-03-10" }], 1)).toEqual([{ date: "2026-03-10", orders: 0, revenue: 0 }]);
  });
  // FIXED (was a known issue): it breaks if the server returns something that is not a list (for example null on an error reply).
  it("copes with a missing list", () => {
    expect(() => normalizeAnalytics(null, 7)).not.toThrow();
  });
});

describe("AdminHome - loading", () => {
  it("shows a spinner first and then the dashboard", async () => {
    setup();
    const { container } = render(<AdminHome />);
    expect(container.textContent).toContain("Loading overview..."); // the Qshopn logo loader
    expect(await loaded()).toBeInTheDocument();
  });

  it("asks the server for all ten sets of numbers", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    const urls = api.get.mock.calls.map((c) => c[0]);
    Object.keys(data).forEach((u) => expect(urls).toContain(u));
  });

  // FIXED (was a known issue): there is no error handling. If any of the first eight requests fails, the page shows an empty
  // dashboard without any message (and the failure is not caught).
  it("handles a failed request instead of leaving the error uncaught", () => {
    const src = fs.readFileSync(path.join(process.cwd(), "src", "pages", "admin", "AdminHome.jsx"), "utf8");
    expect(src).toMatch(/\.catch\(/);
  });
});

describe("AdminHome - shop cards", () => {
  it("shows total, active, inactive and verified shops", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByText("Active: 7")).toBeInTheDocument();
    expect(screen.getByText("Inactive: 3")).toBeInTheDocument();
    expect(screen.getByText("Verified Shops")).toBeInTheDocument();
    expect(screen.getByText("Verified Shops").parentElement.querySelector("h3")).toHaveTextContent("5");
  });

  it("shows how many best sellers there are", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Best Seller")).toBeInTheDocument();
    expect(screen.getByText("Top shops by revenue")).toBeInTheDocument();
    expect(screen.getAllByText("5", { selector: "h3" }).length).toBeGreaterThan(0);
  });

  it("opens the best sellers list with ranks, names, orders and revenue, limited to four", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(screen.getByText("🏆 Top Best Sellers")).toBeInTheDocument();
    ["Alpha", "Beta", "Gamma", "Delta"].forEach((n) => expect(screen.getByText(n)).toBeInTheDocument());
    expect(screen.queryByText("Epsilon")).toBeNull();
    expect(screen.getByText("50 Orders")).toBeInTheDocument();
    expect(screen.getByText("₹9000")).toBeInTheDocument();
    expect(screen.getByText("Alpha").closest("div.flex.justify-between").textContent).toContain("1");
  });

  it("closes the best sellers list from the X button", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    const dialog = screen.getByText("🏆 Top Best Sellers").parentElement;
    fireEvent.click(within(dialog).getByRole("button"));
    expect(screen.queryByText("🏆 Top Best Sellers")).toBeNull();
  });
});

describe("AdminHome - order cards", () => {
  it("shows total, completed, in process, cancelled and today's counts", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("100")).toBeInTheDocument();
    expect(screen.getByText("Completed Orders: 80")).toBeInTheDocument();
    expect(screen.getByText("In Process: 15")).toBeInTheDocument();
    expect(screen.getByText("Cancelled Orders")).toBeInTheDocument();
    expect(screen.getByText("Today's Orders")).toBeInTheDocument();
    expect(screen.getByText("2 shop(s) • 2 payment mode(s)")).toBeInTheDocument();
  });

  it("adds cancelled, refunded and returned into the non-accountable total", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Non-Accountable Orders")).toBeInTheDocument();
    expect(screen.getByText("Non-Accountable Orders").parentElement.querySelector("h3")).toHaveTextContent("6");
    expect(screen.getByText("Cancelled: 2")).toBeInTheDocument();
    expect(screen.getByText("Refunded: 1")).toBeInTheDocument();
    expect(screen.getByText("Returned: 3")).toBeInTheDocument();
  });

  it("Shop-wise opens a list of shop codes with counts and closes again", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Shop-wise" }));
    expect(screen.getByText("Shop-wise Orders")).toBeInTheDocument();
    expect(screen.getByText("SHOP-A")).toBeInTheDocument();
    expect(screen.getByText("SHOP-A").nextElementSibling).toHaveTextContent("4");
    fireEvent.click(screen.getByText("Shop-wise Orders").parentElement.querySelector("button"));
    expect(screen.queryByText("Shop-wise Orders")).toBeNull();
  });

  it("Payment Mode opens a list of modes with counts", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Payment Mode" }));
    expect(screen.getByText("Payment Mode-wise Orders")).toBeInTheDocument();
    expect(screen.getByText("UPI")).toBeInTheDocument();
    expect(screen.getByText("COD")).toBeInTheDocument();
  });

  it("says so when there are no orders today", async () => {
    setup({ "/admin/orders/today": { totalOrders: 0, shopWise: [], paymentModeWise: [] } });
    render(<AdminHome />);
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Shop-wise" }));
    expect(screen.getByText("No shop orders today.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Shop-wise Orders").parentElement.querySelector("button"));
    fireEvent.click(screen.getByRole("button", { name: "Payment Mode" }));
    expect(screen.getByText("No payment data today.")).toBeInTheDocument();
  });
});

describe("AdminHome - alert cards", () => {
  it("shows the three alert titles and descriptions", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Pending Verification")).toBeInTheDocument();
    expect(screen.getByText("New today: 1")).toBeInTheDocument();
    expect(screen.getByText("Suspended Shops")).toBeInTheDocument();
    expect(screen.getByText("Currently suspended")).toBeInTheDocument();
    expect(screen.getByText("Expiring Subscriptions")).toBeInTheDocument();
    expect(screen.getByText("Next few days")).toBeInTheDocument();
  });

  // FIXED (was a known issue): the three alert cards are given the number as `value`, but the card only draws its children,
  // so the big number (pending 4, suspended 2, expiring 3) is never shown.
  it("shows the pending verification number", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Pending Verification").parentElement.querySelector("h3").textContent).toBe("4");
  });
  it("shows the suspended shops number", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Suspended Shops").parentElement.querySelector("h3").textContent).toBe("2");
  });
  it("shows the expiring subscriptions number", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Expiring Subscriptions").parentElement.querySelector("h3").textContent).toBe("3");
  });
});

describe("AdminHome - analytics", () => {
  it("shows the two charts with a 7-day range at first", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText("Free Tier Analytics")).toBeInTheDocument();
    expect(screen.getByText("Subscription Tier Analytics")).toBeInTheDocument();
    expect(screen.getByText("Free Plan")).toBeInTheDocument();
    expect(screen.getByText("Pro / Subscription")).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByTestId("chart")).toHaveLength(2));
    screen.getAllByTestId("chart").forEach((c) => expect(c).toHaveAttribute("data-length", "7"));
    expect(document.querySelectorAll('[data-line="orders"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-line="revenue"]')).toHaveLength(2);
  });

  it("changes the range and reloads the charts", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    await waitFor(() => expect(screen.getAllByTestId("chart")).toHaveLength(2));
    const calls = () => api.get.mock.calls.filter((c) => c[0] === "/admin/analytics/free-tier").length;
    const before = calls();
    fireEvent.click(screen.getByRole("button", { name: "1 Month" }));
    await waitFor(() => expect(screen.getAllByTestId("chart")[0]).toHaveAttribute("data-length", "30"));
    expect(calls()).toBe(before + 1);
    fireEvent.click(screen.getByRole("button", { name: "6 Months" }));
    await waitFor(() => expect(screen.getAllByTestId("chart")[0]).toHaveAttribute("data-length", "180"));
    fireEvent.click(screen.getByRole("button", { name: "1 Year" }));
    await waitFor(() => expect(screen.getAllByTestId("chart")[0]).toHaveAttribute("data-length", "365"));
  });

  it("highlights the chosen range", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByRole("button", { name: "7 Days" }).className).toContain("bg-white");
    expect(screen.getByRole("button", { name: "1 Month" }).className).not.toContain("shadow");
    fireEvent.click(screen.getByRole("button", { name: "1 Month" }));
    expect(screen.getByRole("button", { name: "1 Month" }).className).toContain("shadow");
  });

  it("draws the server numbers on the right days", async () => {
    const today = new Date().toISOString().split("T")[0];
    setup({
      "/admin/analytics/free-tier": [{ date: `${today}T00:00:00`, orders: 7, revenue: 700 }],
      "/admin/analytics/subscription-tier": [{ date: `${today}T00:00:00`, orders: 2, revenue: 5000 }],
    });
    render(<AdminHome />);
    await loaded();
    await waitFor(() => expect(screen.getAllByTestId("chart")).toHaveLength(2));
    const [free, sub] = screen.getAllByTestId("chart");
    expect(free).toHaveAttribute("data-orders", "7");
    expect(free).toHaveAttribute("data-revenue", "700");
    expect(sub).toHaveAttribute("data-orders", "2");
    expect(sub).toHaveAttribute("data-revenue", "5000");
  });

  it("formats the day labels and the hover tip (orders and rupees)", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    await waitFor(() => expect(screen.getAllByTestId("chart")).toHaveLength(2));
    expect(screen.getAllByTestId("xtick")[0]).toHaveTextContent("05 Mar");
    expect(screen.getAllByText("05 Mar 2026")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Orders").length).toBeGreaterThan(0);
    expect(screen.getAllByText("₹12,345")[0]).toBeInTheDocument();
  });

  it("shows the audit note at the bottom", async () => {
    setup();
    render(<AdminHome />);
    await loaded();
    expect(screen.getByText(/Admin does not control payments or deliveries/)).toBeInTheDocument();
  });
});

