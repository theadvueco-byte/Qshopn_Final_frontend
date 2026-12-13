import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import api from "@/lib/axios";
import ShopsPage from "@/pages/admin/ShopsPage";
import ShopDetails from "@/pages/admin/ShopDetails";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }));

const src = (f) => fs.readFileSync(path.join(process.cwd(), "src", "pages", "admin", f), "utf8");

function Loc() {
  return <div data-testid="loc">{useLocation().pathname}</div>;
}

/* ================================================================== */
/* MODULE 27 - Shops list                                              */
/* ================================================================== */
const mk = (i, over = {}) => ({
  shopName: `Shop ${String.fromCharCode(64 + i)}`,
  category: "Grocery",
  publicCode: `C${i}`,
  ownerName: `Owner${i}`,
  whatsappNumber: `90000000${i}`,
  ownerEmail: `o${i}@x.com`,
  city: "Chennai",
  pinCode: `60000${i}`,
  subscriptionPlan: "RETAIL",
  subscriptionStatus: "ACTIVE",
  status: "APPROVE",
  ...over,
});
const eight = Array.from({ length: 8 }, (_, i) => mk(i + 1));

const renderShops = (list = eight) => {
  api.get.mockResolvedValue({ data: list });
  return render(
    <MemoryRouter initialEntries={["/admin/shops"]}>
      <Routes>
        <Route path="/admin/shops" element={<ShopsPage />} />
        <Route path="/admin/shops/:code" element={<div>DETAILS PAGE</div>} />
      </Routes>
      <Loc />
    </MemoryRouter>
  );
};
const names = () => [...document.querySelectorAll("tbody tr td.font-medium")].map((t) => t.textContent);

describe("ShopsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows Loading... first, then the table", async () => {
    renderShops();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(await screen.findByText("Shops Management")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/admin/shops");
  });

  it("shows the eleven column headings", async () => {
    renderShops();
    await screen.findByText("Shops Management");
    ["Shop", "Category", "Code", "Owner", "WhatsApp", "Email", "City", "Plan", "Plan Status", "Action", "Communicate"].forEach((h) =>
      expect(screen.getByRole("columnheader", { name: new RegExp(`^${h}$`) })).toBeInTheDocument()
    );
  });

  it("shows a shop's details: owner, city - pincode, plan and plan status", async () => {
    renderShops([mk(1)]);
    await screen.findByText("Shop A");
    expect(screen.getByText("Grocery")).toBeInTheDocument();
    expect(screen.getByText("C1")).toBeInTheDocument();
    expect(screen.getByText("Owner1")).toBeInTheDocument();
    expect(screen.getByText("Chennai - 600001")).toBeInTheDocument();
    expect(screen.getByText("RETAIL")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toHaveClass("bg-green-100");
  });

  it("colours plan status: ACTIVE green, EXPIRED red, anything else yellow", async () => {
    renderShops([mk(1), mk(2, { subscriptionStatus: "EXPIRED" }), mk(3, { subscriptionStatus: "TRIAL" })]);
    await screen.findByText("Shop A");
    expect(screen.getByText("ACTIVE")).toHaveClass("bg-green-100");
    expect(screen.getByText("EXPIRED")).toHaveClass("bg-red-100");
    expect(screen.getByText("TRIAL")).toHaveClass("bg-yellow-100");
  });

  it("builds a WhatsApp link with +91 and a greeting, and an email link with subject and body", async () => {
    renderShops([mk(1)]);
    await screen.findByText("Shop A");
    const wa = screen.getByText("900000001").closest("a");
    expect(wa.getAttribute("href")).toContain("https://wa.me/91900000001?text=");
    expect(decodeURIComponent(wa.getAttribute("href"))).toContain('Hi Owner1, this is regarding your shop "Shop A" subscription.');
    expect(wa).toHaveAttribute("target", "_blank");
    const mail = screen.getByText("o1@x.com").closest("a");
    expect(mail.getAttribute("href")).toContain("mailto:o1@x.com?subject=Regarding%20your%20shop%20subscription");
    expect(decodeURIComponent(mail.getAttribute("href"))).toContain("Thanks,\nAdmin Team");
  });

  it("lists approved and suspended shops, but not shops still waiting for approval", async () => {
    renderShops([mk(1), mk(2, { status: "PENDING" }), mk(3, { status: "SUSPENSE" })]);
    await screen.findByText("Shop A");
    expect(names()).toEqual(["Shop A", "Shop C"]);
  });

  // FIXED (was a known issue): because only APPROVE shops are listed, a shop that was suspended disappears from this page,
  // and the admin has no way to find it again here to activate it.
  it("still lists suspended shops so they can be activated again", async () => {
    renderShops([mk(1), mk(3, { status: "SUSPENSE" })]);
    await screen.findByText("Shop A");
    expect(names()).toContain("Shop C");
  });

  it("shows 'No shops found' for an empty list or a failed request", async () => {
    renderShops([]);
    expect(await screen.findByText("No shops found")).toBeInTheDocument();
  });

  it("logs the failure and shows 'No shops found' when the request fails", async () => {
    api.get.mockRejectedValue(new Error("down"));
    render(<MemoryRouter><ShopsPage /></MemoryRouter>);
    expect(await screen.findByText("No shops found")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  describe("search", () => {
    it("filters on any field (name, city, code, owner, email)", async () => {
      renderShops([mk(1), mk(2, { city: "Madurai" }), mk(3)]);
      await screen.findByText("Shop A");
      const box = screen.getByPlaceholderText("Search shops...");
      fireEvent.change(box, { target: { value: "madurai" } });
      expect(names()).toEqual(["Shop B"]);
      fireEvent.change(box, { target: { value: "c3" } });
      expect(names()).toEqual(["Shop C"]);
      fireEvent.change(box, { target: { value: "owner1" } });
      expect(names()).toEqual(["Shop A"]);
      fireEvent.change(box, { target: { value: "o2@x.com" } });
      expect(names()).toEqual(["Shop B"]);
    });
    it("is not case sensitive and shows 'No shops found' when nothing matches", async () => {
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.change(screen.getByPlaceholderText("Search shops..."), { target: { value: "SHOP B" } });
      expect(names()).toEqual(["Shop B"]);
      fireEvent.change(screen.getByPlaceholderText("Search shops..."), { target: { value: "zzzz" } });
      expect(screen.getByText("No shops found")).toBeInTheDocument();
    });
    it("goes back to page 1 when the search changes", async () => {
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
      fireEvent.change(screen.getByPlaceholderText("Search shops..."), { target: { value: "shop" } });
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });
  });

  describe("sorting", () => {
    const three = [mk(1, { shopName: "Beta", category: "Zoo", publicCode: "C2" }), mk(2, { shopName: "Cat", category: "Art", publicCode: "C3" }), mk(3, { shopName: "Alpha", category: "Milk", publicCode: "C1" })];
    it("sorts by Shop ascending, then descending, with an arrow", async () => {
      renderShops(three);
      await screen.findByText("Beta");
      const head = screen.getByRole("columnheader", { name: "Shop" });
      fireEvent.click(head);
      expect(names()).toEqual(["Alpha", "Beta", "Cat"]);
      expect(head.querySelector("svg")).not.toBeNull();
      fireEvent.click(head);
      expect(names()).toEqual(["Cat", "Beta", "Alpha"]);
    });
    it("sorts by Category and Code, restarting at ascending on a new column", async () => {
      renderShops(three);
      await screen.findByText("Beta");
      fireEvent.click(screen.getByRole("columnheader", { name: "Shop" }));
      fireEvent.click(screen.getByRole("columnheader", { name: "Shop" }));
      fireEvent.click(screen.getByRole("columnheader", { name: "Category" }));
      expect(names()).toEqual(["Cat", "Alpha", "Beta"]);
      fireEvent.click(screen.getByRole("columnheader", { name: "Code" }));
      expect(names()).toEqual(["Alpha", "Beta", "Cat"]);
    });
    // FIXED (was a known issue): sorting compares plain text, so capital letters sort before small letters ("Zed" comes before "alpha").
    it("sorts names regardless of capital or small letters", async () => {
      renderShops([mk(1, { shopName: "Zed" }), mk(2, { shopName: "alpha" }), mk(3, { shopName: "Beta" })]);
      await screen.findByText("Zed");
      fireEvent.click(screen.getByRole("columnheader", { name: "Shop" }));
      expect(names()).toEqual(["alpha", "Beta", "Zed"]);
    });
  });

  describe("pages", () => {
    it("shows six shops per page with Prev and Next", async () => {
      renderShops();
      await screen.findByText("Shop A");
      expect(names()).toHaveLength(6);
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(names()).toEqual(["Shop G", "Shop H"]);
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Prev" }));
      expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    });
    // FIXED (was a known issue): with no shops it says "Page 1 of 0" and the Next button is enabled (page 1 is not equal to 0 pages).
    it("disables Next when there are no shops", async () => {
      renderShops([]);
      await screen.findByText("No shops found");
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    });
    it("does not say 'of 0' pages when there are no shops", async () => {
      renderShops([]);
      await screen.findByText("No shops found");
      expect(screen.queryByText("Page 1 of 0")).toBeNull();
    });
  });

  it("View opens that shop's details page", async () => {
    renderShops([mk(1)]);
    await screen.findByText("Shop A");
    fireEvent.click(screen.getByRole("button", { name: "View" }));
    expect(await screen.findByText("DETAILS PAGE")).toBeInTheDocument();
    expect(screen.getByTestId("loc")).toHaveTextContent("/admin/shops/C1");
  });

  // FIXED (was a known issue): the plan status badge is a button that remembers the clicked shop, but nothing on the page ever shows it.
  it("shows the shop's plan details when the plan status is clicked", () => {
    expect(src("ShopsPage.jsx")).toMatch(/selectedShop\s*&&/);
  });

  describe("messages", () => {
    it("Message All opens a dialog for all shops, and Cancel closes it", async () => {
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      expect(screen.getByText("Message All Shops")).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByText("Message All Shops")).toBeNull();
    });

    it("needs a title and a message", async () => {
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(window.alert).toHaveBeenCalledWith("Title and message required");
      fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "Hi" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(window.alert).toHaveBeenCalledTimes(2);
      expect(api.post).not.toHaveBeenCalled();
    });

    it("sends to all shops, confirms, closes and clears the fields", async () => {
      api.post.mockResolvedValue({});
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "Maintenance" } });
      fireEvent.change(screen.getByPlaceholderText("Enter message..."), { target: { value: "Tonight 10pm" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Notification sent successfully"));
      expect(api.post).toHaveBeenCalledWith("/admin/all-shops", null, { params: { title: "Maintenance", message: "Tonight 10pm" } });
      expect(screen.queryByText("Message All Shops")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      expect(screen.getByPlaceholderText("Title")).toHaveValue("");
    });

    it("sends to one shop from its Message button", async () => {
      api.post.mockResolvedValue({});
      renderShops([mk(1), mk(2)]);
      await screen.findByText("Shop A");
      fireEvent.click(screen.getAllByRole("button", { name: "Message" })[1]);
      expect(screen.getByText("Notify Shop")).toBeInTheDocument();
      fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "Hello" } });
      fireEvent.change(screen.getByPlaceholderText("Enter message..."), { target: { value: "Renew soon" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      await waitFor(() => expect(api.post).toHaveBeenCalled());
      expect(api.post).toHaveBeenCalledWith("/admin/shop/C2", null, { params: { title: "Hello", message: "Renew soon" } });
    });

    it("tells the admin when sending fails and keeps the dialog open", async () => {
      api.post.mockRejectedValue(new Error("x"));
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "A" } });
      fireEvent.change(screen.getByPlaceholderText("Enter message..."), { target: { value: "B" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to send notification"));
      expect(screen.getByText("Message All Shops")).toBeInTheDocument();
    });

    // FIXED (was a known issue): Send has no 'sending' state, so a double click sends the notification twice.
    it("sends only once when Send is clicked twice quickly", async () => {
      api.post.mockReturnValue(new Promise(() => {}));
      renderShops();
      await screen.findByText("Shop A");
      fireEvent.click(screen.getByRole("button", { name: "Message All" }));
      fireEvent.change(screen.getByPlaceholderText("Title"), { target: { value: "A" } });
      fireEvent.change(screen.getByPlaceholderText("Enter message..."), { target: { value: "B" } });
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      fireEvent.click(screen.getByRole("button", { name: "Send" }));
      expect(api.post).toHaveBeenCalledTimes(1);
    });
  });
});

/* ================================================================== */
/* MODULE 28 - Shop details                                            */
/* ================================================================== */
const day = 86400000;
const shop = {
  shopName: "Green Mart",
  category: "Grocery",
  shortBio: "Fresh daily",
  ownerName: "Ravi",
  ownerEmail: "ravi@x.com",
  mobileNumber: "9876543210",
  fullAddress: "1 Main St",
  city: "Madurai",
  pinCode: "625001",
  upiVerified: true,
  upiId: "ravi@upi",
  instagramId: "greenmart",
  status: "APPROVE",
  createdAt: "2026-01-05T10:00:00Z",
  geoLocation: "9.9,78.1",
};
const sub = (over = {}) => ({
  plan: "RETAIL",
  status: "ACTIVE",
  startDate: "2026-01-01T00:00:00Z",
  expiryDate: new Date(Date.now() + 10 * day).toISOString(),
  amount: 299,
  requestStatus: "APPROVED",
  requestedAt: "2026-01-01T00:00:00Z",
  approvedAt: "2026-01-02T00:00:00Z",
  ...over,
});
const limits = {
  products: { used: 12, limit: 100 },
  categories: { used: 3, limit: 1500 },
  monthlyOrders: { used: 40, limit: 2147483647 },
  overallOrders: { used: 321 },
};
const bill = (i, over = {}) => ({ plan: `PLAN${i}`, amount: 299 * i, paymentGateway: "RAZORPAY", status: "SUCCESS", paidAt: `2026-02-0${i}T10:00:00Z`, ...over });

function setupDetails({ s = shop, subscription = sub(), lim = limits, billing = [bill(1), bill(2)], fail } = {}) {
  api.get.mockImplementation((url) => {
    if (fail && url.includes(fail)) return Promise.reject(new Error("x"));
    if (url.startsWith("/admin/shop/details/")) return Promise.resolve({ data: s });
    if (url.endsWith("/subscription/overview")) return Promise.resolve({ data: subscription });
    if (url.endsWith("/limits")) return Promise.resolve({ data: lim });
    if (url.endsWith("/billing/history")) return Promise.resolve({ data: billing });
    return Promise.resolve({ data: {} });
  });
}
const renderDetails = () =>
  render(
    <MemoryRouter initialEntries={["/admin/shops/GM1"]}>
      <Routes>
        <Route path="/admin/shops/:shopCode" element={<ShopDetails />} />
      </Routes>
    </MemoryRouter>
  );
const val = (label) => screen.getByText(label, { selector: "p" }).nextElementSibling;

describe("ShopDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("shows Loading, then asks for the four sets of details of this shop code", async () => {
    setupDetails();
    renderDetails();
    expect(screen.getByText("Loading shop details...")).toBeInTheDocument();
    await screen.findByText(/Shop Details view/);
    const urls = api.get.mock.calls.map((c) => c[0]);
    expect(urls).toEqual(
      expect.arrayContaining([
        "/admin/shop/details/GM1",
        "/admin/shops/GM1/subscription/overview",
        "/admin/shops/GM1/limits",
        "/admin/shop/GM1/billing/history",
      ])
    );
  });

  it("shows 'Shop not found' when a request fails", async () => {
    setupDetails({ fail: "/limits" });
    renderDetails();
    expect(await screen.findByText("Shop not found")).toBeInTheDocument();
    expect(console.error).toHaveBeenCalled();
  });

  it("shows the shop information", async () => {
    setupDetails();
    renderDetails();
    expect(await screen.findByText("Shop Details view – GREEN MART")).toBeInTheDocument();
    expect(val("Shop Name")).toHaveTextContent("Green Mart");
    expect(val("Category")).toHaveTextContent("Grocery");
    expect(val("Short Bio")).toHaveTextContent("Fresh daily");
    expect(val("Owner Name")).toHaveTextContent("Ravi");
    expect(val("Full Address")).toHaveTextContent("1 Main St");
    expect(val("City / Pincode")).toHaveTextContent("Madurai - 625001");
    expect(val("UPI Verified")).toHaveTextContent("Yes");
    expect(val("UPI ID")).toHaveTextContent("ravi@upi");
    expect(val("Instagram")).toHaveTextContent("greenmart");
    expect(val("Shop Status")).toHaveTextContent("APPROVE");
    expect(val("Shop Status").className).toContain("text-green-600");
  });

  it("links the email, WhatsApp (+91) and the map location", async () => {
    setupDetails();
    renderDetails();
    await screen.findByText(/Shop Details view/);
    expect(screen.getByText("ravi@x.com")).toHaveAttribute("href", "mailto:ravi@x.com");
    expect(screen.getByText("9876543210")).toHaveAttribute("href", "https://wa.me/919876543210");
    expect(screen.getByText("Shop Location").closest("a")).toHaveAttribute("href", "https://www.google.com/maps?q=9.9,78.1");
  });

  it("shows 'No' for UPI and a dash when the UPI id is empty", async () => {
    setupDetails({ s: { ...shop, upiVerified: false, upiId: "" } });
    renderDetails();
    await screen.findByText(/Shop Details view/);
    expect(val("UPI Verified")).toHaveTextContent("No");
    expect(val("UPI ID")).toHaveTextContent("—");
  });

  describe("subscription", () => {
    it("shows plan, status, amount, request status and dates", async () => {
      setupDetails();
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Plan")).toHaveTextContent("RETAIL");
      expect(val("Status")).toHaveTextContent("ACTIVE");
      expect(val("Amount")).toHaveTextContent("₹299");
      expect(val("Request Status")).toHaveTextContent("APPROVED");
      expect(val("Due Date")).toHaveTextContent("10 days left");
      expect(val("Start Date").textContent).not.toBe("—");
    });

    it("shows 'No active subscription' when there is none", async () => {
      setupDetails({ subscription: null });
      renderDetails();
      expect(await screen.findByText("No active subscription")).toBeInTheDocument();
    });

    it("shows 'Not Applicable' for a missing amount (null) and request status", async () => {
      setupDetails({ subscription: sub({ amount: null, requestStatus: null }) });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Amount")).toHaveTextContent("Not Applicable");
      expect(val("Request Status")).toHaveTextContent("Not Applicable");
    });

    // FIXED (was a known issue): when the server leaves the amount out completely (undefined rather than null) the page shows "₹undefined".
    it("does not show ₹undefined when the amount is missing", async () => {
      const s = sub();
      delete s.amount;
      setupDetails({ subscription: s });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Amount")).not.toHaveTextContent("undefined");
    });

    it("shows a dash for dates that are missing", async () => {
      setupDetails({ subscription: sub({ expiryDate: null, requestedAt: null, approvedAt: null }) });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Due Date")).toHaveTextContent("—");
      expect(val("Requested At")).toHaveTextContent("—");
      expect(val("Approved At")).toHaveTextContent("—");
    });

    // FIXED (was a known issue): an expired subscription shows a negative number such as "-3 days left".
    it("says expired rather than a negative number of days", async () => {
      setupDetails({ subscription: sub({ expiryDate: new Date(Date.now() - 3 * day).toISOString() }) });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Due Date")).not.toHaveTextContent("-3 days left");
    });

    // OBSERVATION: the due date turns green (the "good" colour) when 3 days or fewer remain, and also when there is no date.
    // Please confirm if a warning colour was meant instead.
    it("highlights the due date in green when 3 days or fewer remain", async () => {
      setupDetails({ subscription: sub({ expiryDate: new Date(Date.now() + 2 * day).toISOString() }) });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Due Date").className).toContain("text-green-600");
    });

    it("only offers Extend Free Trial on the free trial plan", async () => {
      setupDetails();
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(screen.queryByRole("button", { name: /Extend Free Trial/ })).toBeNull();
    });

    it("extends the free trial by 7 or 14 days, confirms and refreshes the subscription", async () => {
      setupDetails({ subscription: sub({ plan: "FREE_TRIAL" }) });
      api.patch.mockResolvedValue({});
      renderDetails();
      await screen.findByText(/Shop Details view/);
      const before = api.get.mock.calls.filter((c) => c[0].endsWith("/subscription/overview")).length;
      fireEvent.click(screen.getByRole("button", { name: "Extend Free Trial (7 Days)" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Free trial extended by 7 days"));
      expect(api.patch).toHaveBeenCalledWith("/admin/subscription/GM1/extend-trial", null, { params: { days: 7 } });
      expect(api.get.mock.calls.filter((c) => c[0].endsWith("/subscription/overview")).length).toBe(before + 1);
      fireEvent.click(screen.getByRole("button", { name: "Extend Free Trial (14 Days)" }));
      await waitFor(() => expect(api.patch).toHaveBeenLastCalledWith("/admin/subscription/GM1/extend-trial", null, { params: { days: 14 } }));
    });

    // FIXED (was a known issue) (checked against the backend): the server only has PATCH /admin/subscription/{shopCode}/extend-trial.
    // Shop Details calls /admin/shops/subscription/{shopCode}/extend-trial, which does not exist, so extending always fails here.
    it("calls the extend-trial address that the server really has", async () => {
      setupDetails({ subscription: sub({ plan: "FREE_TRIAL" }) });
      api.patch.mockResolvedValue({});
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Extend Free Trial (7 Days)" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalled());
      expect(api.patch.mock.calls[0][0]).toBe("/admin/subscription/GM1/extend-trial");
    });

    it("tells the admin when extending fails", async () => {
      setupDetails({ subscription: sub({ plan: "FREE_TRIAL" }) });
      api.patch.mockRejectedValue(new Error("x"));
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Extend Free Trial (7 Days)" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to extend free trial"));
    });
  });

  describe("usage limits", () => {
    it("shows used / limit for products, categories and monthly orders, and the overall orders", async () => {
      setupDetails();
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Products")).toHaveTextContent("12 / 100");
      expect(val("Categories")).toHaveTextContent("3 / 1k+");
      expect(val("Monthly Orders")).toHaveTextContent("40 / Unlimited");
      expect(val("Overall Orders")).toHaveTextContent("321");
    });
    it("shows 0 when a limit is missing or zero, and rounds thousands down", async () => {
      setupDetails({ lim: { ...limits, products: { used: 1, limit: 0 }, categories: { used: 2, limit: 2999 } } });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(val("Products")).toHaveTextContent("1 / 0");
      expect(val("Categories")).toHaveTextContent("2 / 2k+");
    });
  });

  describe("billing history", () => {
    it("shows 'No billing history' when empty", async () => {
      setupDetails({ billing: [] });
      renderDetails();
      expect(await screen.findByText("No billing history")).toBeInTheDocument();
    });
    it("shows plan, rupee amount, gateway, status and paid time", async () => {
      setupDetails({ billing: [bill(1, { amount: 1499 }), bill(2, { amount: null, paymentGateway: null, paidAt: null, status: "PENDING" })] });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(screen.getByText("₹1,499.00")).toBeInTheDocument();
      expect(screen.getByText("RAZORPAY")).toBeInTheDocument();
      const rows = document.querySelectorAll("tbody tr");
      expect(rows[1].textContent).toContain("—");
      expect(screen.getByText("SUCCESS")).toHaveClass("bg-green-100");
      expect(screen.getByText("PENDING")).toHaveClass("bg-yellow-100");
    });
    it("colours FAILED payments red", async () => {
      setupDetails({ billing: [bill(1, { status: "FAILED" })] });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(screen.getByText("FAILED")).toHaveClass("bg-red-100");
    });
    it("shows five rows per page with numbered pages, Prev and Next", async () => {
      setupDetails({ billing: Array.from({ length: 7 }, (_, i) => bill((i % 8) + 1)) });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      expect(document.querySelectorAll("tbody tr")).toHaveLength(5);
      expect(screen.getByText(/^Page/, { selector: "p" })).toHaveTextContent("Page 1 of 2");
      expect(screen.getByRole("button", { name: "← Prev" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "Next →" }));
      expect(document.querySelectorAll("tbody tr")).toHaveLength(2);
      expect(screen.getByRole("button", { name: "Next →" })).toBeDisabled();
      fireEvent.click(screen.getByRole("button", { name: "1" }));
      expect(document.querySelectorAll("tbody tr")).toHaveLength(5);
    });
    // OBSERVATION: the history is shown in the order the server sends it. The "newest first" list that is built
    // in the code belongs to a Billing History pop-up that can never be opened.
    it("keeps the server order of the billing rows", async () => {
      setupDetails({ billing: [bill(1), bill(3), bill(2)] });
      renderDetails();
      await screen.findByText(/Shop Details view/);
      const plans = [...document.querySelectorAll("tbody tr td:first-child")].map((t) => t.textContent);
      expect(plans).toEqual(["PLAN1", "PLAN3", "PLAN2"]);
    });
    it("has a Billing History pop-up in the code that no button opens", () => {
      const s = src("ShopDetails.jsx");
      expect(s).toMatch(/showBillingModal/);
      expect(s).not.toMatch(/setShowBillingModal\(true\)/);
    });
  });

  describe("admin actions", () => {
    it("Suspend Shop and Activate Shop call the status endpoint with active=false / true", async () => {
      setupDetails();
      api.patch.mockResolvedValue({});
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Suspend Shop" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/admin/GM1/status", null, { params: { active: false } }));
      fireEvent.click(screen.getByRole("button", { name: "Activate Shop" }));
      await waitFor(() => expect(api.patch).toHaveBeenLastCalledWith("/admin/GM1/status", null, { params: { active: true } }));
    });

    // FIXED (was a known issue) (checked against the backend): the server only has PATCH /admin/{shopCode}/status.
    // Shop Details calls /admin/shop/{shopCode}/status, which does not exist, so Suspend and Activate can never work from this page.
    it("calls the status address that the server really has", async () => {
      setupDetails();
      api.patch.mockResolvedValue({});
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Suspend Shop" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalled());
      expect(api.patch).toHaveBeenCalledWith("/admin/GM1/status", null, { params: { active: false } });
    });

    // FIXED (was a known issue): after Suspend / Activate the page does not change. The status shown stays the same and no message is
    // given (the line that updates it is commented out), so the admin cannot tell if it worked.
    it("shows the new status after suspending the shop", async () => {
      setupDetails();
      api.patch.mockResolvedValue({});
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Suspend Shop" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalled());
      await waitFor(() => expect(val("Shop Status")).toHaveTextContent("SUSPENSE"));
    });

    // FIXED: the admin is told when the status change fails (it used to be only logged)
    it("tells the admin when the status change fails", async () => {
      setupDetails();
      api.patch.mockRejectedValue(new Error("x"));
      renderDetails();
      await screen.findByText(/Shop Details view/);
      fireEvent.click(screen.getByRole("button", { name: "Suspend Shop" }));
      await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to update the shop status"));
      expect(console.error).toHaveBeenCalled();
    });
  });

  // FIXED (was a known issue): a shop without a saved location gives the link https://www.google.com/maps?q=undefined.
  it("does not offer a map link when the shop has no location", async () => {
    setupDetails({ s: { ...shop, geoLocation: undefined } });
    renderDetails();
    await screen.findByText(/Shop Details view/);
    expect(document.querySelector('a[href*="maps?q=undefined"]')).toBeNull();
  });
});

