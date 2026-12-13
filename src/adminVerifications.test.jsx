import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import api from "@/lib/axios";
import Verifications from "@/pages/admin/Verifications";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("@/components/ui/select", () => {
  const React = require("react");
  const Ctx = React.createContext(null);
  return {
    Select: ({ value, onValueChange, children }) => (
      <Ctx.Provider value={{ onValueChange }}>
        <div data-testid="sortselect" data-value={value}>{children}</div>
      </Ctx.Provider>
    ),
    SelectTrigger: ({ children }) => <div>{children}</div>,
    SelectValue: ({ placeholder }) => <span>{placeholder}</span>,
    SelectContent: ({ children }) => <div>{children}</div>,
    SelectItem: ({ value, children }) => {
      const c = React.useContext(Ctx);
      return <button data-testid={`opt-${value}`} onClick={() => c.onValueChange(value)}>{children}</button>;
    },
  };
});

const mk = (i, over = {}) => ({
  publicCode: `V${i}`,
  shopName: `Shop ${String.fromCharCode(64 + i)}`,
  ownerName: `Owner${i}`,
  city: "Chennai",
  category: "Grocery",
  whatsappNumber: `90000000${i}`,
  ownerEmail: `o${i}@x.com`,
  status: "PENDING",
  active: false,
  createdAt: `2026-01-0${i}T10:00:00Z`,
  ...over,
});
const details = (over = {}) => ({
  shopName: "Shop A",
  ownerName: "Owner1",
  ownerEmail: "o1@x.com",
  mobileNumber: "900000001",
  city: "Chennai",
  pinCode: "600001",
  category: "Grocery",
  status: "PENDING",
  fullAddress: "12 Anna Salai",
  shopPhotoUrl: "/uploads/photo.png",
  logoUrl: "/uploads/logo.png",
  upiScreenshotUrl: "/uploads/upi.png",
  upiVerified: true,
  ...over,
});

function setup(list = [mk(1), mk(2), mk(3)], det = details()) {
  api.get.mockImplementation((url) => {
    if (url === "/admin/shops") return Promise.resolve({ data: list });
    if (url.startsWith("/admin/shop/details/")) return Promise.resolve({ data: det });
    return Promise.resolve({ data: {} });
  });
}
const names = () => [...document.querySelectorAll("tbody tr td:first-child .font-semibold")].map((x) => x.textContent);
const modal = () => document.querySelector("div.fixed.inset-0.z-50");
const open = async (n = 0) => {
  fireEvent.click(screen.getAllByRole("button", { name: "Review" })[n]);
  await screen.findByText("Basic Information");
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(window, "alert").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("Verifications - list", () => {
  it("shows Loading first, then the table with all eight columns", async () => {
    setup();
    render(<Verifications />);
    expect(screen.getByText("Loading verification requests...")).toBeInTheDocument();
    expect(await screen.findByText("Verification Requests")).toBeInTheDocument();
    ["Shop", "Owner", "WhatsApp", "Email", "Status", "Action", "Active", "Created"].forEach((h) =>
      expect(screen.getByRole("columnheader", { name: h })).toBeInTheDocument()
    );
  });

  it("shows each shop with city • category, owner, contact, status and Online/Offline", async () => {
    setup([mk(1, { status: "APPROVE", active: true }), mk(2)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    expect(screen.getAllByText("Chennai • Grocery")).toHaveLength(2);
    expect(screen.getByText("Owner1")).toBeInTheDocument();
    expect(screen.getByText("900000001")).toBeInTheDocument();
    expect(screen.getByText("o1@x.com")).toBeInTheDocument();
    expect(screen.getByText("APPROVE")).toHaveClass("bg-green-100");
    expect(screen.getByText("PENDING")).toHaveClass("bg-orange-100");
    expect(screen.getByText("Online")).toBeInTheDocument();
    expect(screen.getByText("Offline")).toBeInTheDocument();
  });

  it("shows the created date in Indian medium format", async () => {
    setup([mk(1, { createdAt: "2026-01-05T10:00:00Z" })]);
    render(<Verifications />);
    expect(await screen.findByText("5 Jan 2026")).toBeInTheDocument();
  });

  it("shows an empty table (no message) when there are no shops or the request fails", async () => {
    api.get.mockRejectedValue(new Error("x"));
    render(<Verifications />);
    await screen.findByText("Verification Requests");
    expect(document.querySelectorAll("tbody tr")).toHaveLength(0);
    expect(console.error).toHaveBeenCalled();
  });

  it("lists shops of every status, not only the ones waiting for approval", async () => {
    setup([mk(1, { status: "APPROVE" }), mk(2, { status: "PENDING" }), mk(3, { status: "SUSPENSE" })]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    expect(names()).toHaveLength(3);
  });
});

describe("Verifications - search, sort, pages", () => {
  it("searches by shop name, owner or city, ignoring capitals", async () => {
    setup([mk(1), mk(2, { city: "Madurai" }), mk(3, { ownerName: "Kumar" })]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    const box = screen.getByPlaceholderText("Search by shop, owner, or city...");
    fireEvent.change(box, { target: { value: "MADURAI" } });
    expect(names()).toEqual(["Shop B"]);
    fireEvent.change(box, { target: { value: "kumar" } });
    expect(names()).toEqual(["Shop C"]);
    fireEvent.change(box, { target: { value: "shop a" } });
    expect(names()).toEqual(["Shop A"]);
  });

  it("does not search on email or WhatsApp number", async () => {
    setup();
    render(<Verifications />);
    await screen.findByText("Shop A");
    fireEvent.change(screen.getByPlaceholderText("Search by shop, owner, or city..."), { target: { value: "o1@x.com" } });
    expect(names()).toEqual([]);
  });

  it("sorts by Shop Name, Status or Created At and the arrow button flips the direction", async () => {
    setup([
      mk(1, { shopName: "beta", status: "PENDING", createdAt: "2026-03-01T00:00:00Z" }),
      mk(2, { shopName: "Alpha", status: "APPROVE", createdAt: "2026-01-01T00:00:00Z" }),
      mk(3, { shopName: "Cat", status: "SUSPENSE", createdAt: "2026-02-01T00:00:00Z" }),
    ]);
    render(<Verifications />);
    await screen.findByText("beta");
    fireEvent.click(screen.getByTestId("opt-shopName"));
    expect(names()).toEqual(["Alpha", "beta", "Cat"]);
    const flip = screen.getByText("Sort by").parentElement.querySelector("button.h-10.w-10");
    fireEvent.click(flip);
    expect(names()).toEqual(["Cat", "beta", "Alpha"]);
    fireEvent.click(screen.getByTestId("opt-status"));
    expect(names()).toEqual(["Cat", "beta", "Alpha"]);
    fireEvent.click(flip);
    expect(names()).toEqual(["Alpha", "beta", "Cat"]);
    fireEvent.click(screen.getByTestId("opt-createdAt"));
    expect(names()).toEqual(["Alpha", "Cat", "beta"]);
  });

  it("shows fifteen shops per page and numbered pages with Prev and Next", async () => {
    setup(Array.from({ length: 17 }, (_, i) => mk((i % 9) + 1, { publicCode: `P${i}`, shopName: `S${String(i).padStart(2, "0")}` })));
    render(<Verifications />);
    await screen.findByText("S00");
    expect(names()).toHaveLength(15);
    expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(names()).toEqual(["S15", "S16"]);
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "1" }));
    expect(names()).toHaveLength(15);
  });

  it("hides the page buttons when everything fits on one page", async () => {
    setup();
    render(<Verifications />);
    await screen.findByText("Shop A");
    expect(screen.queryByRole("button", { name: "Next" })).toBeNull();
  });

  it("goes back to page 1 when searching", async () => {
    setup(Array.from({ length: 17 }, (_, i) => mk((i % 9) + 1, { publicCode: `P${i}`, shopName: `S${String(i).padStart(2, "0")}` })));
    render(<Verifications />);
    await screen.findByText("S00");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.change(screen.getByPlaceholderText("Search by shop, owner, or city..."), { target: { value: "S0" } });
    await waitFor(() => expect(names()[0]).toBe("S00"));
  });
});

describe("Verifications - review dialog", () => {
  it("Review loads that shop's details and shows them", async () => {
    setup();
    render(<Verifications />);
    await screen.findByText("Shop A");
    fireEvent.click(screen.getAllByRole("button", { name: "Review" })[0]);
    expect(screen.getByText("Shop Verification")).toBeInTheDocument();
    expect(screen.getByText("Loading shop details...")).toBeInTheDocument();
    await screen.findByText("Basic Information");
    expect(api.get).toHaveBeenCalledWith("/admin/shop/details/V1");
    const info = (l) => screen.getByText(l, { selector: "p" }).nextElementSibling.textContent;
    expect(info("Shop Name")).toBe("Shop A");
    expect(info("Owner")).toBe("Owner1");
    expect(info("Mobile")).toBe("900000001");
    expect(info("Pin Code")).toBe("600001");
    expect(screen.getByText("12 Anna Salai")).toBeInTheDocument();
  });

  it("shows the shop photo and logo, and only the ones that exist", async () => {
    setup([mk(1)], details({ logoUrl: null }));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(screen.getByText("Shop Photo")).toBeInTheDocument();
    expect(screen.queryByText("Shop Logo")).toBeNull();
  });

  it("enlarges an image when clicked, and closes it from the X or the dark area", async () => {
    setup([mk(1)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(document.querySelector('img[src="/uploads/photo.png"]'));
    const big = document.querySelectorAll('img[src="/uploads/photo.png"]');
    expect(big).toHaveLength(2);
    fireEvent.click(big[1].parentElement.querySelector("button"));
    expect(document.querySelectorAll('img[src="/uploads/photo.png"]')).toHaveLength(1);
    fireEvent.click(document.querySelector('img[src="/uploads/photo.png"]'));
    fireEvent.click(document.querySelectorAll('img[src="/uploads/photo.png"]')[1].parentElement.parentElement);
    expect(document.querySelectorAll('img[src="/uploads/photo.png"]')).toHaveLength(1);
  });

  it("turns a Windows path (C:\\...) into a web path", async () => {
    setup([mk(1)], details({ shopPhotoUrl: "C:\\uploads\\photo.png" }));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    const srcs = [...document.querySelectorAll("img")].map((i) => i.getAttribute("src"));
    expect(srcs).toContain("/uploads\\photo.png");
    expect(srcs.some((s) => s.startsWith("C:"))).toBe(false);
  });

  it("offers View Receipt when a UPI screenshot exists and 'Not Uploaded' when not", async () => {
    setup([mk(1)]);
    const { unmount } = render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(screen.getByRole("button", { name: "View Receipt" }));
    expect(document.querySelector('img[src="/uploads/upi.png"]')).not.toBeNull();
    unmount();
    setup([mk(1)], details({ upiScreenshotUrl: null }));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(screen.getByText("Not Uploaded")).toBeInTheDocument();
  });

  it("shows UPI Verification as Verified and keeps the Send ₹1 button hidden", async () => {
    setup([mk(1)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(screen.getByText("Verified")).toHaveClass("bg-green-100");
    expect(screen.queryByText(/Send ₹1/)).toBeNull();
  });

  it("shows Pending with the Send ₹1 button when the UPI is not verified, and blocks approval", async () => {
    setup([mk(1)], details({ upiVerified: false }));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(screen.getByText("Pending")).toHaveClass("bg-orange-100");
    expect(screen.getByText(/Send ₹1 to Shop Owner/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve & Activate" })).toBeDisabled();
  });

  it("Approve & Activate is disabled until the details have loaded", async () => {
    setup([mk(1)]);
    api.get.mockImplementation((url) => (url === "/admin/shops" ? Promise.resolve({ data: [mk(1)] }) : new Promise(() => {})));
    render(<Verifications />);
    await screen.findByText("Shop A");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    expect(screen.getByRole("button", { name: "Approve & Activate" })).toBeDisabled();
  });

  it("approves: activates the shop, updates its row, confirms and closes", async () => {
    setup([mk(1)]);
    api.post.mockResolvedValue({});
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Approve & Activate" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Shop activated successfully"));
    expect(api.post).toHaveBeenCalledWith("/admin/shop/activate/V1");
    expect(screen.queryByText("Shop Verification")).toBeNull();
    expect(screen.getByText("APPROVE")).toBeInTheDocument();
    expect(screen.getByText("Online")).toBeInTheDocument();
  });

  it("tells the admin when approving fails and keeps the dialog open", async () => {
    setup([mk(1)]);
    api.post.mockRejectedValue(new Error("x"));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Approve & Activate" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to activate shop"));
    expect(screen.getByText("Shop Verification")).toBeInTheDocument();
    expect(screen.getAllByText("PENDING").length).toBeGreaterThan(0);
  });

  it("closes with Cancel and with the ✕ button", async () => {
    setup([mk(1)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Shop Verification")).toBeNull();
    await open();
    fireEvent.click(within(modal()).getAllByRole("button", { name: "✕" })[0]);
    expect(screen.queryByText("Shop Verification")).toBeNull();
  });

  // FIXED (was a known issue): if the details cannot be loaded the dialog says "Loading shop details..." forever; the error is only logged.
  it("shows an error when the shop details cannot be loaded", async () => {
    api.get.mockImplementation((url) => (url === "/admin/shops" ? Promise.resolve({ data: [mk(1)] }) : Promise.reject(new Error("x"))));
    render(<Verifications />);
    await screen.findByText("Shop A");
    fireEvent.click(screen.getByRole("button", { name: "Review" }));
    await waitFor(() => expect(console.error).toHaveBeenCalled());
    expect(screen.queryByText("Loading shop details...")).toBeNull();
  });

  // FIXED (was a known issue): the "Send ₹1 to Shop Owner" button sets a flag, but the UPI QR component (UpiQrPay) is never drawn,
  // so clicking it shows nothing and the admin cannot verify the UPI from this page.
  it("shows the UPI QR to pay ₹1 when 'Send ₹1 to Shop Owner' is clicked", async () => {
    setup([mk(1)], details({ upiVerified: false, upiId: "ravi@upi" }));
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    fireEvent.click(screen.getByText(/Send ₹1 to Shop Owner/));
    expect(screen.getByText("Pay ₹1 to verify UPI")).toBeInTheDocument();
  });

  // FIXED (was a known issue): the page keeps a "reject note" but has no Reject button, so a shop can only be approved, never rejected.
  it("lets the admin reject a shop with a note", async () => {
    setup([mk(1)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(screen.getByRole("button", { name: /reject/i })).toBeInTheDocument();
  });

  // FIXED (was a known issue): the pictures have no alt text, so a screen reader cannot describe them.
  it("gives the document images alt text", async () => {
    setup([mk(1)]);
    render(<Verifications />);
    await screen.findByText("Shop A");
    await open();
    expect(document.querySelector('img[src="/uploads/photo.png"]')).toHaveAttribute("alt");
  });
});

