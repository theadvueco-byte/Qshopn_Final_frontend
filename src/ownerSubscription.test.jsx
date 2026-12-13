import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import "@/i18n";
import api from "@/lib/axios";
import OwnerSubscriptionPage from "@/pages/dashboard/OwnerSubscriptionPage";
import SubscriptionCallback from "@/pages/dashboard/SubscriptionCallback";
import PricingSection from "@/components/ownerdashboard/PricingSection";
import { generateInvoicePDF } from "@/components/ownerdashboard/generateInvoice";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

const pdf = {
  setFillColor: vi.fn(),
  rect: vi.fn(),
  roundedRect: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  setTextColor: vi.fn(),
  setDrawColor: vi.fn(),
  line: vi.fn(),
  text: vi.fn(),
  save: vi.fn(),
  internal: { pageSize: { getWidth: () => 595, getHeight: () => 842 } },
};
vi.mock("jspdf", () => {
  const ctor = vi.fn(function () { return pdf; });
  return { default: ctor, jsPDF: ctor };
});

const shopRows = [{ shopName: "My Cool Shop", publicCode: "ABC123", area: "T Nagar", city: "Chennai", pincode: "600017", whatsappNumber: "9876543210" }];
const invoices = [
  { invoice: "INV-1", date: "2025-01-10T10:00:00", plan: "RETAIL", amount: 199, payment: "UPI", status: "SUCCESS" },
  { invoice: "INV-2", date: "2025-03-01T17:30:00", plan: "GROWTH", amount: 299, payment: "CARD", status: "SUCCESS" },
  { invoice: "INV-3", date: "2025-03-05T09:00:00", plan: "GROWTH", amount: 299, payment: "CARD", status: "FAILED" },
];
const sub = { plan: "growth", status: "ACTIVE", startDate: "2025-01-10T00:00:00.123456", expiryDate: "2025-04-10T00:00:00" };

let ctx;
function setupApi(over = {}) {
  ctx = { sub, history: invoices, shop: shopRows, ...over };
  api.get.mockImplementation((url) => {
    const ok = (data) => Promise.resolve({ data });
    if (url === "/owner/subscription") return ctx.sub instanceof Error ? Promise.reject(ctx.sub) : ok(ctx.sub);
    if (url === "/owner/billing-history") return ctx.history instanceof Error ? Promise.reject(ctx.history) : ok(ctx.history);
    if (url === "/owner/shop") return ok(ctx.shop);
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

const renderPage = () =>
  render(
    <MemoryRouter>
      <OwnerSubscriptionPage />
    </MemoryRouter>
  );
const loaded = () => screen.findByText("Current Subscription");
const tile = (label) => screen.getByText(label, { selector: "p.uppercase" }).nextElementSibling;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("shopCode", "ABC123");
  window.alert = vi.fn();
  window.history.replaceState({}, "", "/");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2025-03-10T12:00:00"));
  setupApi();
});
afterEach(() => vi.useRealTimers());

/* ================================================================== */
describe("OwnerSubscriptionPage - current plan", () => {
  it("shows a loader first", () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("asks for the subscription of the saved shop", async () => {
    renderPage();
    await loaded();
    expect(api.get).toHaveBeenCalledWith("/owner/subscription", { params: { shopId: "ABC123" } });
  });

  it("shows plan, status, dates, payment method, billing cycle and balance due", async () => {
    renderPage();
    await loaded();
    expect(tile("Plan")).toHaveTextContent("GROWTH");
    expect(screen.getByText("● ACTIVE")).toBeInTheDocument();
    expect(tile("Start Date")).toHaveTextContent("10 Jan 2025");
    expect(tile("Expiry Date")).toHaveTextContent("10 Apr 2025");
    expect(tile("Payment Method")).toHaveTextContent("Razorpay");
    expect(tile("Billing Cycle")).toHaveTextContent("3 Months");
    expect(tile("Balance Due")).toHaveTextContent("Due in 31 days");
  });

  it.each([
    ["2025-03-10T00:00:00", "Due Today"],
    ["2025-03-11T00:00:00", "Due in 1 day"],
    ["2025-03-09T00:00:00", "Expired"],
  ])("a plan expiring on %s shows '%s'", async (expiry, text) => {
    setupApi({ sub: { ...sub, expiryDate: expiry } });
    renderPage();
    await loaded();
    expect(tile("Balance Due")).toHaveTextContent(text);
  });

  it.each([
    ["2025-01-10T00:00:00", "2025-02-10T00:00:00", "1 Month"],
    ["2025-01-10T00:00:00", "2026-01-10T00:00:00", "1 Year"],
    ["2025-01-10T00:00:00", "2027-01-10T00:00:00", "2 Years"],
    ["2025-01-10T00:00:00", "2025-03-20T00:00:00", "3 Months"],
  ])("billing cycle from %s to %s is '%s'", async (start, end, text) => {
    setupApi({ sub: { ...sub, startDate: start, expiryDate: end } });
    renderPage();
    await loaded();
    expect(tile("Billing Cycle")).toHaveTextContent(text);
  });

  it("shows '-' when dates are missing", async () => {
    setupApi({ sub: { ...sub, startDate: null, expiryDate: null } });
    renderPage();
    await loaded();
    expect(tile("Start Date")).toHaveTextContent("-");
    expect(tile("Billing Cycle")).toHaveTextContent("-");
    expect(tile("Balance Due")).toHaveTextContent("-");
  });

  it("lists the included features for the GROWTH plan only", async () => {
    renderPage();
    await loaded();
    ["Unlimited Products", "QR Orders", "UPI & COD", "Advanced Analytics"].forEach((f) => expect(screen.getByText(`✓ ${f}`)).toBeInTheDocument());
  });

  it("shows no feature chips for other plans", async () => {
    setupApi({ sub: { ...sub, plan: "retail" } });
    renderPage();
    await loaded();
    expect(screen.queryByText("✓ QR Orders")).toBeNull();
  });

  it("shows an empty details area when the subscription cannot be loaded", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupApi({ sub: new Error("500") });
    renderPage();
    await loaded();
    expect(screen.getByRole("button", { name: "Renew" })).toBeDisabled();
    err.mockRestore();
  });

  // FIXED (was a known issue): with no saved shop code the page never stops loading.
  it("does not stay on the loader when there is no saved shop code", async () => {
    localStorage.clear();
    renderPage();
    await act(async () => {});
    expect(screen.queryByText("Loading...")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSubscriptionPage - paying", () => {
  it("shows Renew for a paid plan and Upgrade for the free trial", async () => {
    const { unmount } = renderPage();
    await loaded();
    expect(screen.getByRole("button", { name: "Renew" })).toBeInTheDocument();
    unmount();
    setupApi({ sub: { ...sub, plan: "free_trial" } });
    renderPage();
    await loaded();
    expect(screen.getAllByRole("button", { name: "Upgrade" })[0]).toBeInTheDocument();
  });

  it("Renew starts a payment for the current plan and shows the redirect overlay", async () => {
    api.post.mockResolvedValueOnce({ data: { payment_url: "https://pay.test/x" } });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Renew" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/owner/subscription/pay?plan=GROWTH"));
    expect(await screen.findByText("Redirecting to secure payment...")).toBeInTheDocument();
    expect(screen.getByText("Please do not refresh or close this page")).toBeInTheDocument();
    err.mockRestore();
  });

  it("alerts and removes the overlay when the payment cannot be started", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("500"));
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Renew" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to start payment"));
    expect(screen.queryByText("Redirecting to secure payment...")).toBeNull();
    err.mockRestore();
  });

  // FIXED (was a known issue): on the free trial "Upgrade" asks the server to pay for a plan called FREE_TRIAL.
  it("does not try to pay for the FREE_TRIAL plan itself", async () => {
    api.post.mockResolvedValue({ data: { payment_url: "x" } });
    setupApi({ sub: { ...sub, plan: "free_trial" } });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    renderPage();
    await loaded();
    fireEvent.click(screen.getAllByRole("button", { name: "Upgrade" })[0]);
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalledWith("/owner/subscription/pay?plan=FREE_TRIAL");
    err.mockRestore();
  });

  it("alerts after returning from a successful payment", async () => {
    window.history.replaceState({}, "", "/?success=true");
    renderPage();
    await loaded();
    expect(window.alert.mock.calls.map((c) => c[0].trim())).toContain("Payment successful");
  });

  it("alerts after a failed verification", async () => {
    window.history.replaceState({}, "", "/?success=false");
    renderPage();
    await loaded();
    expect(window.alert.mock.calls.map((c) => c[0].trim())).toContain("Payment verification failed");
  });

  // FIXED (was a known issue): the page and the pricing section both react to ?success=true, so the owner sees the alert twice.
  it("shows the payment result only once", async () => {
    window.history.replaceState({}, "", "/?success=true");
    renderPage();
    await loaded();
    expect(window.alert).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSubscriptionPage - invoice and billing history", () => {
  it("Download Invoice is enabled once a successful payment exists and saves the newest one", async () => {
    renderPage();
    await loaded();
    const btn = screen.getByRole("button", { name: "Download Invoice" });
    await waitFor(() => expect(btn).toBeEnabled());
    fireEvent.click(btn);
    expect(pdf.save).toHaveBeenCalledWith("Invoice-INV-2.pdf");
  });

  it("Download Invoice stays disabled when no payment succeeded", async () => {
    setupApi({ history: [invoices[2]] });
    renderPage();
    await loaded();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/owner/shop"));
    expect(screen.getByRole("button", { name: "Download Invoice" })).toBeDisabled();
  });

  it("lists billing history with date, time, plan, amount, payment and a coloured status", async () => {
    renderPage();
    await loaded();
    const row = (await screen.findByText("INV-2")).closest("tr");
    expect(row).toHaveTextContent("01 Mar 2025");
    expect(row).toHaveTextContent(/5:30\s?pm/i);
    expect(row).toHaveTextContent("GROWTH");
    expect(row).toHaveTextContent("₹299");
    expect(row).toHaveTextContent("CARD");
    expect(within(row).getByText("SUCCESS").className).toContain("text-green-600");
    expect(within(screen.getByText("INV-3").closest("tr")).getByText("FAILED").className).toContain("text-red-600");
  });

  it("shows page 1 of 1 and disabled pager buttons for a short history", async () => {
    renderPage();
    await loaded();
    await screen.findByText("INV-1");
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
  });

  it("shows 5 invoices per page and moves between pages", async () => {
    const many = Array.from({ length: 7 }, (_, i) => ({ ...invoices[0], invoice: `INV-${i + 10}`, date: `2025-02-0${i + 1}T10:00:00` }));
    setupApi({ history: many });
    renderPage();
    await loaded();
    await screen.findByText("INV-10");
    expect(document.querySelectorAll("tbody tr")).toHaveLength(5);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(document.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Prev" }));
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
  });

  it("copes with a history request that fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupApi({ history: new Error("500") });
    renderPage();
    await loaded();
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByText("Page 1 of 1")).toBeInTheDocument();
    err.mockRestore();
  });
});

/* ================================================================== */
describe("PricingSection", () => {
  const renderPricing = (props = {}) => render(<PricingSection onPay={vi.fn()} currentPlanName="growth" {...props} />);
  const plan = (name) => screen.getByRole("heading", { name, level: 3 }).closest("div.rounded-3xl");

  it("shows four plans with prices and billing cycles", () => {
    renderPricing();
    expect(screen.getByText("Available Plans")).toBeInTheDocument();
    expect(plan("FREE")).toHaveTextContent("Free");
    expect(plan("RETAIL")).toHaveTextContent("₹199 / 1 Month");
    expect(plan("GROWTH")).toHaveTextContent("₹299 / 1 Month");
    expect(plan("BUSINESS")).toHaveTextContent("₹2999 / 1 Year");
  });

  it("marks GROWTH as recommended and the current plan as Active", () => {
    renderPricing();
    expect(within(plan("GROWTH")).getByText("Recommended")).toBeInTheDocument();
    expect(within(plan("GROWTH")).getByText("Current Plan")).toBeInTheDocument();
    const active = within(plan("GROWTH")).getByRole("button", { name: "Active" });
    expect(active).toBeDisabled();
  });

  it("lists features, dashboard access and usage limits for each plan", () => {
    renderPricing();
    expect(within(plan("RETAIL")).getByText("Monthly Revenue Graph")).toBeInTheDocument();
    expect(plan("FREE")).toHaveTextContent("Total only");
    const limits = plan("FREE").textContent;
    expect(limits).toContain("products");
    expect(limits).toContain("50");
    expect(plan("BUSINESS")).toHaveTextContent("unlimited");
  });

  it("Upgrade on a paid plan calls onPay with the plan id", () => {
    const onPay = vi.fn();
    renderPricing({ onPay });
    fireEvent.click(within(plan("BUSINESS")).getByRole("button", { name: "Upgrade" }));
    expect(onPay).toHaveBeenCalledWith("business");
  });

  it("the free plan shows 'Get Started' and does not start a payment", () => {
    const onPay = vi.fn();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    renderPricing({ onPay });
    fireEvent.click(within(plan("FREE")).getByRole("button", { name: "Get Started" }));
    expect(onPay).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it("shows 'Redirecting...' and disables the plan being paid for", () => {
    renderPricing({ processingPlan: "retail" });
    const btn = within(plan("RETAIL")).getByRole("button", { name: "Redirecting..." });
    expect(btn).toBeDisabled();
  });

  it("opens a dialog with the full plan details", () => {
    renderPricing();
    fireEvent.click(within(plan("RETAIL")).getByRole("button", { name: "View full plan details" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("RETAIL Plan")).toBeInTheDocument();
    expect(within(dialog).getByText("Ideal for small retail shops going digital.")).toBeInTheDocument();
    expect(within(dialog).getByText("Dashboard")).toBeInTheDocument();
    expect(within(dialog).getByText("Inventory & Products")).toBeInTheDocument();
    expect(within(dialog).getByText("Orders & Earnings")).toBeInTheDocument();
    expect(within(dialog).getByText("Shop Live Page")).toBeInTheDocument();
    expect(within(dialog).getByText("Support System")).toBeInTheDocument();
  });

  it("the details say whether features are included", () => {
    renderPricing();
    fireEvent.click(within(plan("FREE")).getByRole("button", { name: "View full plan details" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Not available")).toBeInTheDocument();
    expect(within(dialog).getByText("Not included")).toBeInTheDocument();
  });

  it("highlights nothing as current when the plan is unknown", () => {
    renderPricing({ currentPlanName: undefined });
    expect(screen.queryByText("Current Plan")).toBeNull();
  });

  // FIXED (was a known issue): the prices in this section (GROWTH 299 a month) disagree with the plan summary in the page (GROWTH 1499 for 3 months).
  it("shows the same GROWTH price as the subscription page's plan summary (₹299 a month, as on the server)", async () => {
    renderPricing();
    expect(plan("GROWTH")).toHaveTextContent("₹299");
    const fs = await import("node:fs");
    const page = fs.readFileSync("src/pages/dashboard/OwnerSubscriptionPage.jsx", "utf8");
    expect(page).toMatch(/GROWTH:\s*\{[^}]*amount:\s*299/);
    expect(page).not.toContain("1499");
  });
});

/* ================================================================== */
describe("SubscriptionCallback", () => {
  function Where() {
    const loc = useLocation();
    return <div data-testid="where">{loc.pathname + loc.search}</div>;
  }
  const renderCallback = () =>
    render(
      <MemoryRouter initialEntries={["/owner/subscription/callback?razorpay_payment_id=pay_1&razorpay_payment_link_id=plink_1"]}>
        <Routes>
          <Route path="/owner/subscription/callback" element={<SubscriptionCallback />} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    );

  it("shows a verifying message and sends the payment ids to the server", async () => {
    api.put.mockReturnValueOnce(new Promise(() => {}));
    renderCallback();
    expect(screen.getByText("Verifying payment, please wait...")).toBeInTheDocument();
    expect(api.put).toHaveBeenCalledWith("/owner/subscription/verify", null, {
      params: { razorpay_payment_id: "pay_1", razorpay_payment_link_id: "plink_1" },
    });
  });

  it("goes back to the subscription page with success=true when verified", async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    renderCallback();
    expect((await screen.findByTestId("where")).textContent).toBe("/dashboard/subscription?success=true");
  });

  it("goes back with success=false when verification fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.put.mockRejectedValueOnce(new Error("400"));
    renderCallback();
    expect((await screen.findByTestId("where")).textContent).toBe("/dashboard/subscription?success=false");
    err.mockRestore();
  });
});

/* ================================================================== */
describe("generateInvoicePDF", () => {
  const plan = { name: "GROWTH", status: "ACTIVE", startDate: "10 Jan 2025", expiryDate: "10 Apr 2025", billingCycle: "3 Months" };
  const invoice = { invoice: "INV-2", date: "2025-03-01T17:30:00", plan: "GROWTH", amount: 299, payment: "CARD", status: "SUCCESS" };
  const texts = () => pdf.text.mock.calls.map((c) => c[0]);

  it("alerts when data is missing and makes no file", () => {
    generateInvoicePDF({ shop: null, plan, invoice });
    expect(window.alert).toHaveBeenCalledWith("Invoice data not ready");
    expect(pdf.save).not.toHaveBeenCalled();
  });

  it("writes the shop, plan and payment details and saves Invoice-<number>.pdf", () => {
    generateInvoicePDF({ shop: shopRows, plan, invoice });
    expect(texts()).toEqual(expect.arrayContaining([
      "Subscription Invoice", "Billed To", "My Cool Shop", "ABC123", "T Nagar, Chennai - 600017", "9876543210",
      "Subscription Plan", "GROWTH", "ACTIVE", "10 Jan 2025", "10 Apr 2025", "3 Months",
      "Payment Details", "INV-2", "CARD", "SUCCESS", "INR 299.00",
    ]));
    expect(pdf.save).toHaveBeenCalledWith("Invoice-INV-2.pdf");
  });

  it("writes the payment date and time in Indian format", () => {
    generateInvoicePDF({ shop: shopRows, plan, invoice });
    expect(texts().some((t) => /01 Mar 2025/.test(t) && /5:30\s?pm/i.test(t))).toBe(true);
  });

  it("adds a footer", () => {
    generateInvoicePDF({ shop: shopRows, plan, invoice });
    expect(texts().some((t) => t.startsWith("Powered by Qshopn"))).toBe(true);
  });
});

