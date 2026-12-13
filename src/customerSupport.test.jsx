import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import SupportTicketsPage from "@/pages/publicpage/SupportTicketsPage";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

// Radix Select needs pointer APIs the test browser lacks, so use a simple stand-in with the same props.
vi.mock("@/components/ui/select", async () => {
  const React = await import("react");
  const Ctx = React.createContext({});
  return {
    Select: ({ value, onValueChange, children }) => (
      <Ctx.Provider value={{ value, onValueChange }}>
        <div data-testid="select" data-value={value}>{children}</div>
      </Ctx.Provider>
    ),
    SelectTrigger: ({ children }) => <div>{children}</div>,
    SelectValue: ({ placeholder }) => <span>{placeholder}</span>,
    SelectContent: ({ children }) => <div>{children}</div>,
    SelectItem: ({ value, children }) => {
      const ctx = React.useContext(Ctx);
      return (
        <button type="button" data-option={value} onClick={() => ctx.onValueChange(value)}>
          {children}
        </button>
      );
    },
  };
});

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };

let ticketResult;
function setupApi() {
  ticketResult = () =>
    Promise.resolve({
      data: {
        id: 77,
        type: "REFUND",
        status: "OPEN",
        message: "My order arrived damaged",
        response: null,
        createdAt: "2025-03-10T12:00:00Z",
        respondedAt: null,
      },
    });
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    if (url.startsWith("/api/public/support/")) return ticketResult();
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function renderSupport() {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter initialEntries={["/ABC123/support"]}>
        <Routes>
          <Route path="/:shopCode/support" element={<SupportTicketsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const loaded = () => screen.findByText("AdvueQShop Help Center");
const ticketIdInput = () => screen.getByPlaceholderText("Enter Ticket ID");
const trackEmailInput = () => screen.getByPlaceholderText("Enter your email");
const trackButton = () => screen.getByRole("button", { name: /Track Ticket/ });
const submitButton = () => screen.getByRole("button", { name: /Submit Ticket|Submitting/ });
const form = () => ({
  orderId: screen.getByPlaceholderText("Order ID"),
  name: screen.getByPlaceholderText("Full Name"),
  email: screen.getByPlaceholderText("Email Address"),
  message: screen.getByPlaceholderText(/Please describe the issue in detail/),
});
const fillTicket = (over = {}) => {
  const f = form();
  fireEvent.change(f.orderId, { target: { value: over.orderId ?? "1234" } });
  fireEvent.change(f.name, { target: { value: over.name ?? "Asha K" } });
  fireEvent.change(f.email, { target: { value: over.email ?? "asha@example.com" } });
  fireEvent.change(f.message, { target: { value: over.message ?? "Item arrived damaged" } });
};
const lookUp = async () => {
  fireEvent.change(ticketIdInput(), { target: { value: "77" } });
  fireEvent.change(trackEmailInput(), { target: { value: "asha@example.com" } });
  fireEvent.click(trackButton());
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.alert = vi.fn();
  global.URL.createObjectURL = vi.fn(() => "blob:qr");
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("SupportTicketsPage - page content", () => {
  it("shows the help center heading, trust badges and the journey guide", async () => {
    renderSupport();
    await loaded();
    expect(screen.getByText("Customer Support Center")).toBeInTheDocument();
    ["Secure & Verified", "Order-Based Assistance", "Trusted by Customers"].forEach((t) => expect(screen.getByText(t)).toBeInTheDocument());
    expect(screen.getByText("Your Shopping Journey with AdvueQShop")).toBeInTheDocument();
    ["Secure Order Placement", "Real-Time Order Tracking", "Manage Payments & Orders", "Support Ticket System", "Shop & Admin Resolution", "Complete Transparency & Trust"].forEach((t) =>
      expect(screen.getByText(t)).toBeInTheDocument()
    );
  });

  it("shows the 24/7 support note", async () => {
    renderSupport();
    await loaded();
    expect(screen.getByText("24/7 Customer Support Available")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("SupportTicketsPage - tracking a ticket", () => {
  it("asks for the email only after a ticket id is typed", async () => {
    renderSupport();
    await loaded();
    expect(screen.queryByPlaceholderText("Enter your email")).toBeNull();
    fireEvent.change(ticketIdInput(), { target: { value: "77" } });
    expect(trackEmailInput()).toBeInTheDocument();
    expect(trackEmailInput()).toHaveAttribute("type", "email");
  });

  it("looks the ticket up by id and email", async () => {
    renderSupport();
    await loaded();
    await lookUp();
    await screen.findByText("Ticket Details & Status");
    expect(api.get).toHaveBeenCalledWith("/api/public/support/77", { params: { email: "asha@example.com" } });
  });

  it("does nothing when the email is empty", async () => {
    renderSupport();
    await loaded();
    fireEvent.change(ticketIdInput(), { target: { value: "77" } });
    fireEvent.click(trackButton());
    await act(async () => {});
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("/api/public/support/"), expect.anything());
    expect(screen.queryByText("Ticket Details & Status")).toBeNull();
  });

  it("shows the type, id, message and the date for an open ticket as 'In Progress'", async () => {
    renderSupport();
    await loaded();
    await lookUp();
    await screen.findByText("Ticket Details & Status");
    expect(screen.getByText("REFUND • #77")).toBeInTheDocument();
    expect(screen.getByText("In Progress")).toBeInTheDocument();
    expect(screen.getByText("My order arrived damaged")).toBeInTheDocument();
    expect(screen.getByText(/Mar 2025/)).toBeInTheDocument();
  });

  it("shows a waiting note when the ticket has no response yet", async () => {
    renderSupport();
    await loaded();
    await lookUp();
    expect(await screen.findByText(/Our support team is reviewing your request/)).toBeInTheDocument();
  });

  it("shows the response and its date for a resolved ticket", async () => {
    ticketResult = () =>
      Promise.resolve({
        data: {
          id: 77,
          type: "COMPLAINT",
          status: "CLOSED",
          message: "Late delivery",
          response: "We have refunded you.",
          createdAt: "2025-03-10T12:00:00Z",
          respondedAt: "2025-03-12T12:00:00Z",
        },
      });
    renderSupport();
    await loaded();
    await lookUp();
    expect(await screen.findByText("Resolved")).toBeInTheDocument();
    expect(screen.getByText("We have refunded you.")).toBeInTheDocument();
    expect(screen.queryByText(/Our support team is reviewing/)).toBeNull();
    expect(screen.getAllByText(/Mar 2025/)).toHaveLength(2);
  });

  it("shows 'Ticket not found' and hides an earlier result", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    renderSupport();
    await loaded();
    await lookUp();
    await screen.findByText("Ticket Details & Status");
    ticketResult = () => Promise.reject(new Error("404"));
    fireEvent.click(trackButton());
    // the shared error state shows the message next to both forms (see the known issue below)
    await waitFor(() => expect(screen.getAllByText("Ticket not found").length).toBeGreaterThan(0));
    expect(screen.queryByText("Ticket Details & Status")).toBeNull();
    err.mockRestore();
  });

  it("shows a spinner state and disables Track while loading", async () => {
    ticketResult = () => new Promise(() => {});
    renderSupport();
    await loaded();
    await lookUp();
    await waitFor(() => expect(trackButton()).toBeDisabled());
  });

  // FIXED (was a known issue): every status other than OPEN (for example ESCALATED or REJECTED) is shown as "Resolved".
  it("does not call a non-open, non-resolved ticket 'Resolved'", async () => {
    ticketResult = () =>
      Promise.resolve({ data: { id: 5, type: "QUERY", status: "ESCALATED", message: "m", response: null, createdAt: null, respondedAt: null } });
    renderSupport();
    await loaded();
    await lookUp();
    await screen.findByText("Ticket Details & Status");
    expect(screen.queryByText("Resolved")).toBeNull();
  });

  it("shows '-' for a missing ticket date", async () => {
    ticketResult = () =>
      Promise.resolve({ data: { id: 5, type: "QUERY", status: "OPEN", message: "m", response: null, createdAt: null, respondedAt: null } });
    renderSupport();
    await loaded();
    await lookUp();
    await screen.findByText("Ticket Details & Status");
    expect(screen.getByText("Your Message").parentElement).toHaveTextContent("-");
  });
});

/* ------------------------------------------------------------------ */
describe("SupportTicketsPage - raising a ticket", () => {
  it("shows every field of the ticket form with defaults", async () => {
    renderSupport();
    await loaded();
    expect(screen.getByText("Raise a Support Ticket")).toBeInTheDocument();
    const [typeSel, targetSel] = screen.getAllByTestId("select");
    expect(typeSel).toHaveAttribute("data-value", "REFUND");
    expect(targetSel).toHaveAttribute("data-value", "OWNER");
    ["Refund Request", "Complaint", "General Query", "Contact Shop Owner", "Escalate to AdvueQShop Admin"].forEach((t) =>
      expect(screen.getByText(t)).toBeInTheDocument()
    );
  });

  it("sends the details as a ticket and tells the customer", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(document.querySelector('[data-option="COMPLAINT"]'));
    fireEvent.click(document.querySelector('[data-option="ADMIN"]'));
    fireEvent.click(submitButton());
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Ticket Raised Successfully"));
    expect(api.post).toHaveBeenCalledWith("/api/public/support", {
      orderId: 1234,
      email: "asha@example.com",
      name: "Asha K",
      type: "COMPLAINT",
      target: "ADMIN",
      message: "Item arrived damaged",
    });
  });

  it("clears the form after a successful submission", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(document.querySelector('[data-option="QUERY"]'));
    fireEvent.click(submitButton());
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    expect(form().orderId).toHaveValue("");
    expect(form().message).toHaveValue("");
    expect(screen.getAllByTestId("select")[0]).toHaveAttribute("data-value", "REFUND");
  });

  it("shows 'Submitting...' and disables the button while sending", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(submitButton());
    const btn = await screen.findByRole("button", { name: /Submitting/ });
    expect(btn).toBeDisabled();
  });

  it("shows the failure message with the server's reason and keeps the form", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({ response: { data: { message: "Order not found" } } });
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.getAllByText("Failed to raise ticket. Please try again. (Order not found)").length).toBeGreaterThan(0));
    expect(form().message).toHaveValue("Item arrived damaged");
    expect(window.alert).not.toHaveBeenCalled();
    err.mockRestore();
  });

  it("shows a plain failure message when the server gives no reason", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("network"));
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.getAllByText("Failed to raise ticket. Please try again.").length).toBeGreaterThan(0));
    err.mockRestore();
  });

  // FIXED (was a known issue): one shared error message is shown at the same time under the track form and the raise form.
  it("shows a failed-ticket message only once, next to the form that failed", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("x"));
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(submitButton());
    await waitFor(() => expect(screen.getAllByText(/Failed to raise ticket/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/Failed to raise ticket/)).toHaveLength(1);
    err.mockRestore();
  });

  // FIXED (was a known issue): the form has no validation, so an empty ticket is sent (with orderId 0).
  it("does not send an empty ticket", async () => {
    renderSupport();
    await loaded();
    fireEvent.click(submitButton());
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalled();
  });

  it("does not send an invalid email address", async () => {
    renderSupport();
    await loaded();
    fillTicket({ email: "not-an-email" });
    fireEvent.click(submitButton());
    await act(async () => {});
    expect(api.post).not.toHaveBeenCalled();
  });

  // FIXED (was a known issue): the customer is never shown the new ticket's id, which is needed to track it.
  it("shows the new ticket id after it is raised", async () => {
    api.post.mockResolvedValueOnce({ data: { id: 321 } });
    renderSupport();
    await loaded();
    fillTicket();
    fireEvent.click(submitButton());
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    expect(window.alert.mock.calls[0][0]).toMatch(/321/);
  });

  // FIXED: a blank order id is sent as nothing (the server treats it as optional) and a non-number is refused
  it("sends a blank order id as null and refuses an order id that is not a number", async () => {
    api.post.mockResolvedValue({ data: {} });
    renderSupport();
    await loaded();
    fillTicket({ orderId: "" });
    fireEvent.click(submitButton());
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].orderId).toBeNull();
    await waitFor(() => expect(window.alert).toHaveBeenCalled());
    fillTicket({ orderId: "ORD-2024-1" });
    fireEvent.click(submitButton());
    expect(await screen.findByText("Order ID must be a number.")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
  });
});

/* ------------------------------------------------------------------ */
describe("SupportTicketsPage - FAQ", () => {
  it("lists five questions with answers hidden", async () => {
    renderSupport();
    await loaded();
    const faq = screen.getByText("Frequently Asked Questions").closest("section");
    expect(within(faq).getAllByRole("button")).toHaveLength(5);
    expect(screen.queryByText(/generally responds within 24–48 hours/)).toBeNull();
  });

  it("opens and closes answers, one at a time", async () => {
    renderSupport();
    await loaded();
    fireEvent.click(screen.getByText("What is the typical response time for support requests?"));
    expect(screen.getByText(/generally responds within 24–48 hours/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Is my personal and order information secure?"));
    expect(screen.queryByText(/generally responds within 24–48 hours/)).toBeNull();
    expect(screen.getByText(/industry-standard security practices/)).toBeInTheDocument();
    fireEvent.click(screen.getByText("Is my personal and order information secure?"));
    expect(screen.queryByText(/industry-standard security practices/)).toBeNull();
  });
});

