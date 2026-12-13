import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import api from "@/lib/axios";
import QrCard from "@/components/ownerdashboard/QrCard";
import RevenueChart from "@/components/ownerdashboard/RevenueChart";
import OrdersChart from "@/components/ownerdashboard/OrdersChart";
import PaymentSplitChart from "@/components/ownerdashboard/PaymentSplitChart";
import StockReport from "@/components/ownerdashboard/StockReport";
import TopSelling from "@/components/ownerdashboard/TopSelling";
import RecentOrders from "@/components/ownerdashboard/RecentOrders";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("recharts", () => {
  const Box = (testid) => ({ data, children }) => (
    <div data-testid={testid} data-points={JSON.stringify(data ?? null)}>{children}</div>
  );
  const Nothing = () => null;
  return {
    ResponsiveContainer: ({ children }) => <div>{children}</div>,
    LineChart: Box("line-chart"),
    BarChart: Box("bar-chart"),
    PieChart: ({ children }) => <div data-testid="pie-chart">{children}</div>,
    Pie: Box("pie"),
    Cell: ({ fill }) => <i data-testid="cell" data-fill={fill} />,
    Line: Nothing,
    Bar: Nothing,
    XAxis: Nothing,
    YAxis: Nothing,
    Tooltip: Nothing,
    CartesianGrid: Nothing,
  };
});

const pdf = {
  setFillColor: vi.fn(),
  rect: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  text: vi.fn(),
  roundedRect: vi.fn(),
  textWithLink: vi.fn(),
  setDrawColor: vi.fn(),
  addImage: vi.fn(),
  save: vi.fn(),
  internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } },
};
vi.mock("jspdf", () => ({ jsPDF: vi.fn(function () { return pdf; }) }));

const wrap = (ui, features = []) => {
  api.get.mockImplementation((url) => {
    if (url === "/api/subscription/features") return Promise.resolve({ data: { features } });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

/* ================================================================== */
describe("QrCard", () => {
  const shopRow = { shopName: "My Cool Shop", publicCode: "ABC123", whatsappNumber: "9876543210", city: "Chennai", category: "Grocery", shopLogoUrl: "/l.png" };

  function setup({ shopCode = "ABC123", shops = [shopRow], qrFails = false } = {}) {
    if (shopCode) localStorage.setItem("shopCode", shopCode);
    localStorage.setItem("fullName", "Asha");
    localStorage.setItem("email", "asha@example.com");
    global.URL.createObjectURL = vi.fn(() => "blob:qr");
    api.get.mockImplementation((url) => {
      if (url === "/owner/shop") return Promise.resolve({ data: shops });
      if (url.endsWith("/qr")) return qrFails ? Promise.reject(new Error("500")) : Promise.resolve({ data: new Blob(["x"]) });
      return Promise.reject(new Error(`unmocked ${url}`));
    });
    return render(<QrCard />);
  }

  it("shows the title, description, shop code and a public link", async () => {
    setup();
    expect(screen.getByText("Your Public Shop")).toBeInTheDocument();
    expect(screen.getByText("Share your shop with customers")).toBeInTheDocument();
    expect(await screen.findByText("ABC123")).toBeInTheDocument();
    const link = screen.getByText("https://abc123.qshopn.com").closest("a");
    expect(link).toHaveAttribute("href", "https://abc123.qshopn.com");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("asks for the shop and its QR using the saved shop code", async () => {
    setup();
    await screen.findByAltText("Shop QR");
    expect(api.get).toHaveBeenCalledWith("/owner/shop");
    expect(api.get).toHaveBeenCalledWith("/owner/shops/ABC123/qr", { responseType: "blob" });
  });

  it("shows the QR as soon as it is ready, with an auto-hide note", async () => {
    setup();
    expect(await screen.findByAltText("Shop QR")).toHaveAttribute("src", "blob:qr");
    expect(screen.getByText("QR will auto-hide in 60 seconds")).toBeInTheDocument();
  });

  it("does nothing when there is no saved shop code", async () => {
    setup({ shopCode: null });
    await act(async () => {});
    expect(api.get).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Loading QR..." })).toBeDisabled();
  });

  it("keeps working when the QR cannot be loaded", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setup({ qrFails: true });
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Loading QR..." })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Download PDF/ })).toBeDisabled();
    err.mockRestore();
  });

  describe("auto-hide", () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
    afterEach(() => vi.useRealTimers());

    it("hides the QR after 60 seconds and offers Show QR Code again", async () => {
      setup();
      for (let i = 0; i < 5; i++) await act(async () => {});
      expect(screen.getByAltText("Shop QR")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(59000));
      expect(screen.getByAltText("Shop QR")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1500));
      expect(screen.queryByAltText("Shop QR")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Show QR Code" }));
      expect(screen.getByAltText("Shop QR")).toBeInTheDocument();
    });
  });

  it("uses 'N/A' details for a shop without optional fields when making the PDF", async () => {
    setup({ shops: [{ shopName: "Bare", publicCode: "ZZ9" }] });
    await screen.findByAltText("Shop QR");
    global.Image = class {
      set src(_v) {
        setTimeout(() => this.onload && this.onload(), 0);
      }
    };
    fireEvent.click(screen.getByRole("button", { name: /Download PDF/ }));
    await waitFor(() => expect(pdf.save).toHaveBeenCalled());
    const texts = pdf.text.mock.calls.map((c) => c[0]);
    expect(texts).toContain("N/A");
  });

  it("builds and saves a PDF with the shop details, link and QR", async () => {
    setup();
    await screen.findByAltText("Shop QR");
    global.Image = class {
      set src(_v) {
        setTimeout(() => this.onload && this.onload(), 0);
      }
    };
    fireEvent.click(screen.getByRole("button", { name: /Download PDF/ }));
    await waitFor(() => expect(pdf.save).toHaveBeenCalledWith("My Cool Shop-Qshopn.pdf"));
    const texts = pdf.text.mock.calls.map((c) => c[0]);
    expect(texts).toEqual(expect.arrayContaining(["My Cool Shop", "Owner:", "Asha", "Email:", "asha@example.com", "Phone:", "9876543210", "Address:", "Chennai", "Category:", "Grocery"]));
    expect(pdf.textWithLink).toHaveBeenCalledWith("https://abc123.qshopn.com", expect.any(Number), expect.any(Number), expect.objectContaining({ url: "https://abc123.qshopn.com" }));
    expect(pdf.addImage).toHaveBeenCalled();
  });

  it("Share opens the phone's share sheet with the shop link", async () => {
    setup();
    await screen.findByText("ABC123");
    navigator.share = vi.fn().mockResolvedValue(undefined);
    fireEvent.click(screen.getByRole("button", { name: /Share/ }));
    await waitFor(() => expect(navigator.share).toHaveBeenCalledWith({
      title: "My Cool Shop",
      text: "Visit My Cool Shop on Qshopn",
      url: "https://abc123.qshopn.com",
    }));
    delete navigator.share;
  });
});

/* ================================================================== */
describe("RevenueChart", () => {
  const data = [{ label: "Week 1", value: 100 }];

  it("shows the title, description and the line chart when the plan allows the range", async () => {
    wrap(<RevenueChart data={data} range="month" onRangeChange={vi.fn()} />, ["REVENUE_GRAPH_MONTH"]);
    expect(await screen.findByTestId("line-chart")).toBeInTheDocument();
    expect(screen.getByText("Revenue Overview")).toBeInTheDocument();
    expect(screen.getByText("Rs. based on time range")).toBeInTheDocument();
    expect(JSON.parse(screen.getByTestId("line-chart").dataset.points)).toEqual(data);
  });

  it("enables only the ranges the plan allows and marks the others with a lock", async () => {
    wrap(<RevenueChart data={data} range="month" onRangeChange={vi.fn()} />, ["REVENUE_GRAPH_MONTH"]);
    await screen.findByTestId("line-chart");
    expect(screen.getByRole("button", { name: /Month/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Week/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Year/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Year/ })).toHaveTextContent("🔒");
  });

  it("calls onRangeChange for an allowed range", async () => {
    const onRangeChange = vi.fn();
    wrap(<RevenueChart data={data} range="month" onRangeChange={onRangeChange} />, ["REVENUE_GRAPH_MONTH", "REVENUE_GRAPH_WEEK"]);
    await screen.findByTestId("line-chart");
    fireEvent.click(screen.getByRole("button", { name: /Week/ }));
    expect(onRangeChange).toHaveBeenCalledWith("week");
  });

  it("does not call onRangeChange for a locked range", async () => {
    const onRangeChange = vi.fn();
    wrap(<RevenueChart data={data} range="month" onRangeChange={onRangeChange} />, ["REVENUE_GRAPH_MONTH"]);
    await screen.findByTestId("line-chart");
    fireEvent.click(screen.getByRole("button", { name: /Year/ }));
    expect(onRangeChange).not.toHaveBeenCalled();
  });

  it("shows an upgrade message instead of the chart when the current range is not allowed", async () => {
    wrap(<RevenueChart data={data} range="year" onRangeChange={vi.fn()} />, ["REVENUE_GRAPH_MONTH"]);
    expect(await screen.findByText(/insights for Year are available on higher plans/)).toBeInTheDocument();
    expect(screen.getByText("Upgrade to Growth or Business plan")).toBeInTheDocument();
    expect(screen.queryByTestId("line-chart")).toBeNull();
  });

  it("shows the upgrade message while the plan is still loading", async () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RevenueChart data={data} range="month" onRangeChange={vi.fn()} />
      </QueryClientProvider>
    );
    expect(screen.queryByTestId("line-chart")).toBeNull();
    expect(screen.getByText(/available on higher plans/)).toBeInTheDocument();
  });
});

/* ================================================================== */
describe("OrdersChart", () => {
  it("shows the bar chart with the months filled in and the range description", async () => {
    wrap(<OrdersChart data={[{ label: "Week 2", count: 5 }]} range="month" onRangeChange={vi.fn()} />, ["ORDER_GRAPH_MONTH"]);
    const chart = await screen.findByTestId("bar-chart");
    expect(JSON.parse(chart.dataset.points)).toEqual([
      { label: "Week 1", value: 0 },
      { label: "Week 2", value: 5 },
      { label: "Week 3", value: 0 },
      { label: "Week 4", value: 0 },
    ]);
    expect(screen.getByText("Orders Overview")).toBeInTheDocument();
    expect(screen.getByText("Orders per Month")).toBeInTheDocument();
  });

  it("adds up several entries that share a label and ignores unknown labels", async () => {
    wrap(
      <OrdersChart data={[{ label: "Mon", count: 2 }, { label: "Mon", count: 3 }, { label: "Funday", count: 9 }]} range="week" onRangeChange={vi.fn()} />,
      ["ORDER_GRAPH_WEEK"]
    );
    const pts = JSON.parse((await screen.findByTestId("bar-chart")).dataset.points);
    expect(pts[0]).toEqual({ label: "Mon", value: 5 });
    expect(pts).toHaveLength(7);
  });

  it("defaults to the week range and to no data", async () => {
    wrap(<OrdersChart onRangeChange={vi.fn()} />, ["ORDER_GRAPH_WEEK"]);
    const pts = JSON.parse((await screen.findByTestId("bar-chart")).dataset.points);
    expect(pts.every((p) => p.value === 0)).toBe(true);
    expect(pts).toHaveLength(7);
  });

  it("disables ranges that are not in the plan and does not switch to them", async () => {
    const onRangeChange = vi.fn();
    wrap(<OrdersChart data={[]} range="week" onRangeChange={onRangeChange} />, ["ORDER_GRAPH_WEEK"]);
    await screen.findByTestId("bar-chart");
    const year = screen.getByRole("button", { name: /Year/ });
    expect(year).toBeDisabled();
    expect(year).toHaveAttribute("title", "Upgrade plan to unlock");
    fireEvent.click(year);
    expect(onRangeChange).not.toHaveBeenCalled();
  });

  it("switches to an allowed range", async () => {
    const onRangeChange = vi.fn();
    wrap(<OrdersChart data={[]} range="week" onRangeChange={onRangeChange} />, ["ORDER_GRAPH_WEEK", "ORDER_GRAPH_YEAR"]);
    await screen.findByTestId("bar-chart");
    fireEvent.click(screen.getByRole("button", { name: /Year/ }));
    expect(onRangeChange).toHaveBeenCalledWith("year");
  });

  it("shows an upgrade message when the current range is not allowed", async () => {
    wrap(<OrdersChart data={[]} range="year" onRangeChange={vi.fn()} />, ["ORDER_GRAPH_WEEK"]);
    expect(await screen.findByText(/insights for Year are available on higher plans/)).toBeInTheDocument();
    expect(screen.queryByTestId("bar-chart")).toBeNull();
  });

  it("highlights the selected range", async () => {
    wrap(<OrdersChart data={[]} range="week" onRangeChange={vi.fn()} />, ["ORDER_GRAPH_WEEK"]);
    await screen.findByTestId("bar-chart");
    expect(screen.getByRole("button", { name: /Week/ }).className).toContain("bg-white");
  });
});

/* ================================================================== */
describe("PaymentSplitChart", () => {
  it("shows the share of each payment method and the total", () => {
    render(<PaymentSplitChart data={[{ name: "COD", value: 3 }, { name: "UPI", value: 1 }]} />);
    expect(screen.getByText("Total 4")).toBeInTheDocument();
    expect(JSON.parse(screen.getByTestId("pie").dataset.points)).toEqual([
      { name: "COD", value: 3, percentage: 75 },
      { name: "UPI", value: 1, percentage: 25 },
    ]);
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getByText("25%")).toBeInTheDocument();
  });

  it("gives each method its own colour, repeating after four", () => {
    render(
      <PaymentSplitChart
        data={[1, 2, 3, 4, 5].map((n) => ({ name: `M${n}`, value: n }))}
      />
    );
    const fills = screen.getAllByTestId("cell").map((c) => c.dataset.fill);
    expect(fills).toEqual(["#22c55e", "#f97316", "#3b82f6", "#a855f7", "#22c55e"]);
  });

  it("shows 0% and a zero total when there are no payments", () => {
    render(<PaymentSplitChart data={[{ name: "COD", value: 0 }]} />);
    expect(screen.getByText("Total 0")).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
  });

  it("copes with no data at all", () => {
    render(<PaymentSplitChart />);
    expect(screen.getByText("Payment Split")).toBeInTheDocument();
    expect(screen.getByText("Total 0")).toBeInTheDocument();
  });
});

/* ================================================================== */
describe("StockReport", () => {
  const data = {
    lowStockCount: 2,
    outOfStockCount: 3,
    lowStockProducts: [
      { productName: "Dal", sellingPrice: 60, stock: 2 },
      { productName: "Rice", sellingPrice: 80, stock: 1 },
    ],
    outOfStockProducts: [{ productName: "Salt", sellingPrice: 10, stock: 0 }],
  };

  it("renders nothing without data", () => {
    const { container } = render(<StockReport data={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the low and out-of-stock counts", () => {
    render(<StockReport data={data} />);
    expect(screen.getByText("Warehouse Stock")).toBeInTheDocument();
    const low = screen.getAllByText("Low Stock")[0].closest("div.rounded-2xl");
    expect(within(low).getByText("2")).toBeInTheDocument();
    const out = screen.getAllByText("Out of Stock")[0].closest("div.rounded-2xl");
    expect(within(out).getByText("3")).toBeInTheDocument();
  });

  it("previews only the first two products, low stock first", () => {
    render(<StockReport data={data} />);
    expect(screen.getByText("Dal")).toBeInTheDocument();
    expect(screen.getByText("Rice")).toBeInTheDocument();
    expect(screen.queryByText("Salt")).toBeNull();
    expect(screen.getAllByText("₹60 · Stock: 2")).toHaveLength(1);
  });

  it("opens a list of low stock products", () => {
    render(<StockReport data={data} />);
    fireEvent.click(screen.getAllByRole("button", { name: "View Products" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Low Stock Products")).toBeInTheDocument();
    expect(within(dialog).getByText("Dal")).toBeInTheDocument();
    expect(within(dialog).getByText("Rice")).toBeInTheDocument();
    expect(within(dialog).queryByText("Salt")).toBeNull();
  });

  it("opens a list of out-of-stock products", () => {
    render(<StockReport data={data} />);
    fireEvent.click(screen.getAllByRole("button", { name: "View Products" })[1]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Out of Stock Products")).toBeInTheDocument();
    expect(within(dialog).getByText("Salt")).toBeInTheDocument();
    expect(within(dialog).getByText("₹10 · Stock: 0")).toBeInTheDocument();
  });

  it("shows a friendly message when the chosen list is empty", () => {
    render(<StockReport data={{ ...data, outOfStockProducts: [], outOfStockCount: 0 }} />);
    fireEvent.click(screen.getAllByRole("button", { name: "View Products" })[1]);
    expect(within(screen.getByRole("dialog")).getByText("All good! No products found")).toBeInTheDocument();
  });

  // FIXED (was a known issue): the report crashes when the server leaves out the low-stock or out-of-stock list.
  it("handles missing product lists", () => {
    render(<StockReport data={{ lowStockCount: 0, outOfStockCount: 0 }} />);
    expect(screen.getByText("Warehouse Stock")).toBeInTheDocument();
  });
});

/* ================================================================== */
describe("TopSelling", () => {
  const items = Array.from({ length: 6 }, (_, i) => ({
    name: `Item${i + 1}`,
    quantitySold: i + 1,
    productPrice: 10 * (i + 1),
    revenue: 1000 * (i + 1),
  }));

  it("shows an empty message when there are no sales", () => {
    render(<TopSelling />);
    expect(screen.getByText("No sales data available")).toBeInTheDocument();
    expect(screen.getByText("Top 5")).toBeInTheDocument();
  });

  it("lists only the best five, ranked, with units, unit price and revenue", () => {
    render(<TopSelling products={items} />);
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#5")).toBeInTheDocument();
    expect(screen.queryByText("#6")).toBeNull();
    expect(screen.queryByText("Item6")).toBeNull();
    expect(screen.getByText("1 units sold")).toBeInTheDocument();
    expect(screen.getByText("₹10 per unit")).toBeInTheDocument();
    expect(screen.getByText("₹1,000")).toBeInTheDocument();
  });

  it("gives the top three their own colours", () => {
    render(<TopSelling products={items} />);
    expect(screen.getByText("#1").className).toContain("bg-yellow-400");
    expect(screen.getByText("#2").className).toContain("bg-gray-400");
    expect(screen.getByText("#3").className).toContain("bg-orange-400");
    expect(screen.getByText("#4").className).toContain("bg-gray-200");
  });

  it("says '1 units sold' for a single unit", () => {
    render(<TopSelling products={[items[0]]} />);
    expect(screen.getByText("1 units sold")).toBeInTheDocument();
  });
});

/* ================================================================== */
describe("RecentOrders", () => {
  const orders = [
    { orderId: 1, customerName: "Asha", totalAmount: 1500, status: "COMPLETED" },
    { orderId: 2, customerName: "Ravi", totalAmount: 250, status: "PENDING" },
    { orderId: 3, customerName: "Meena", totalAmount: 75, status: "CANCELLED" },
    { orderId: 4, customerName: "Kiran", totalAmount: 10, status: "NEW" },
    { orderId: 5, customerName: "Divya", totalAmount: 20, status: "PAID" },
    { orderId: 6, customerName: "Hidden", totalAmount: 30, status: "NEW" },
  ];
  const renderOrders = (props) => render(<MemoryRouter><RecentOrders {...props} /></MemoryRouter>);

  it("shows an empty message when there are no orders", () => {
    renderOrders();
    expect(screen.getByText("No recent orders found")).toBeInTheDocument();
  });

  it("links to the full orders page", () => {
    renderOrders({ orders });
    expect(screen.getByText("View All Orders").closest("a")).toHaveAttribute("href", "/dashboard/orders");
  });

  it("lists the latest five orders with id, customer, amount and status", () => {
    renderOrders({ orders });
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("Asha")).toBeInTheDocument();
    expect(screen.getByText("₹1,500")).toBeInTheDocument();
    expect(screen.queryByText("Hidden")).toBeNull();
  });

  it("colours COMPLETED green, PENDING orange and CANCELLED red", () => {
    renderOrders({ orders });
    expect(screen.getByText("COMPLETED").className).toContain("bg-green-100");
    expect(screen.getByText("PENDING").className).toContain("bg-orange-100");
    expect(screen.getByText("CANCELLED").className).toContain("bg-red-100");
  });

  // FIXED (was a known issue): only three statuses have a colour; the app's real statuses (NEW, PAID, CONFIRMED, ...) are all grey.
  it("gives the NEW and PAID statuses their own colours", () => {
    renderOrders({ orders });
    expect(screen.getByText("NEW", { selector: "span" }).className).not.toContain("bg-gray-100");
    expect(screen.getByText("PAID").className).not.toContain("bg-gray-100");
  });
});

