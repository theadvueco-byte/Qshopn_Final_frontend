import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import api from "@/lib/axios";
import OwnerSupportPage from "@/pages/dashboard/OwnerSupportPage";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    patch: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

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

const ticket = (over) => ({
  id: 1,
  raisedBy: "CUSTOMER",
  senderName: "Asha",
  senderEmail: "Asha@Example.COM",
  type: "REFUND",
  message: "My order arrived damaged",
  status: "OPEN",
  response: null,
  createdAt: "2025-03-10T12:00:00Z",
  respondedAt: null,
  ...over,
});

const tickets = [
  ticket(),
  ticket({ id: 2, senderName: "Ravi", type: "QUERY", message: "Where is my order", status: "IN_PROGRESS" }),
  ticket({ id: 3, senderName: "Meena", type: "COMPLAINT", message: "Late delivery", status: "RESOLVED", response: "Sorted it out", respondedAt: "2025-03-11T12:00:00Z" }),
  ticket({ id: 4, senderName: "Kiran", type: "QUERY", message: "Spam", status: "REJECTED" }),
  ticket({ id: 5, raisedBy: "OWNER", senderName: "Owner", type: "QUERY", message: "How do I upgrade", status: "OPEN" }),
  ticket({ id: 6, raisedBy: "OWNER", senderName: "Owner", type: "REFUND", message: "Refund of fee", status: "RESOLVED", response: "Refunded", respondedAt: "2025-03-12T12:00:00Z" }),
];

let ctx;
function setupApi(over = {}) {
  ctx = { tickets, features: ["SUPPORT_BASIC"], ...over };
  api.get.mockImplementation((url) => {
    const ok = (data) => Promise.resolve({ data });
    if (url === "/api/subscription/features") return ok({ features: ctx.features });
    if (url === "/api/owner/support/ABC123") return ctx.tickets instanceof Error ? Promise.reject(ctx.tickets) : ok(ctx.tickets);
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter>
        <OwnerSupportPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
const loaded = () => screen.findByRole("heading", { name: "Support Center" });
const section = (title) => screen.getAllByText(title, { selector: "h3, h4" })[0].closest("div.rounded-2xl");
const row = (name) => screen.getByText(name, { selector: "p.font-semibold" }).closest("div.cursor-pointer");

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("shopCode", "ABC123");
  window.alert = vi.fn();
  setupApi();
});

/* ================================================================== */
describe("OwnerSupportPage - frame", () => {
  it("shows a loader until the plan is known", () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("shows the title and description", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("Manage customer issues and connect with Qshopn support efficiently")).toBeInTheDocument();
  });

  it.each([
    [["SUPPORT_PRIORITY", "SUPPORT_BASIC"], "Priority Support", /Priority Support enabled/],
    [["SUPPORT_BASIC"], "Standard Support", /Standard Support — email & chat/],
    [[], null, /Support access is locked/],
  ])("support level badge for %j", async (features, label, text) => {
    setupApi({ features });
    renderPage();
    await loaded();
    expect(screen.getByText(text)).toBeInTheDocument();
    if (label) expect(screen.getByText(label, { selector: "b" })).toBeInTheDocument();
  });

  it("opens on Customer Queries and switches to Admin Support", async () => {
    renderPage();
    await loaded();
    expect(screen.getByRole("button", { name: "Customer Queries" }).className).toContain("bg-primary");
    fireEvent.click(screen.getByRole("button", { name: "Admin Support" }));
    expect(screen.getByRole("button", { name: "Admin Support" }).className).toContain("bg-primary");
    expect(await screen.findByText("Raise a Support Ticket")).toBeInTheDocument();
  });

  it("shows the help assistant and the footer", async () => {
    renderPage();
    await loaded();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
    expect(screen.getByText(/All Rights Reserved/)).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSupportPage - Customer Queries (module 21)", () => {
  const open = async () => {
    renderPage();
    await loaded();
    await screen.findByText("Asha");
  };

  it("asks for the shop's tickets and shows only those raised by customers", async () => {
    await open();
    expect(api.get).toHaveBeenCalledWith("/api/owner/support/ABC123");
    expect(screen.getByText("Ravi")).toBeInTheDocument();
    expect(screen.queryByText("How do I upgrade")).toBeNull();
  });

  it("does not ask for tickets without a saved shop code", async () => {
    localStorage.removeItem("shopCode");
    renderPage();
    await loaded();
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("/api/owner/support/"));
  });

  it("counts open and closed tickets in the summary", async () => {
    await open();
    const cards = document.querySelectorAll(".grid.sm\\:grid-cols-2 > div");
    expect(cards[0]).toHaveTextContent("Open Tickets");
    expect(cards[0]).toHaveTextContent("2");
    expect(cards[1]).toHaveTextContent("Closed Tickets");
    expect(cards[1]).toHaveTextContent("2");
  });

  it("puts OPEN and IN_PROGRESS in Open Tickets and RESOLVED and REJECTED in Closed Tickets", async () => {
    await open();
    const openSec = within(screen.getAllByText("Open Tickets", { selector: "h3" })[0].closest("div.rounded-2xl"));
    expect(openSec.getByText("Asha")).toBeInTheDocument();
    expect(openSec.getByText("Ravi")).toBeInTheDocument();
    const closedSec = within(screen.getAllByText("Closed Tickets", { selector: "h3" })[0].closest("div.rounded-2xl"));
    expect(closedSec.getByText("Meena")).toBeInTheDocument();
    expect(closedSec.getByText("Kiran")).toBeInTheDocument();
  });

  it("shows an empty message for a section without tickets", async () => {
    setupApi({ tickets: [] });
    renderPage();
    await loaded();
    expect((await screen.findAllByText("No tickets available")).length).toBe(2);
  });

  it("shows a ticket row with the sender's initial, ticket id, type, message, date and status", async () => {
    await open();
    const r = row("Asha");
    expect(within(r).getByText("A")).toBeInTheDocument();
    expect(r).toHaveTextContent("Ticket ID: #1");
    expect(r).toHaveTextContent("REFUND");
    expect(r).toHaveTextContent("My order arrived damaged");
    expect(r).toHaveTextContent("OPEN");
    expect(within(row("Ravi")).getByText("IN PROGRESS")).toBeInTheDocument();
  });

  it("expands a ticket to show the customer's email, message, created time and a Reply button", async () => {
    await open();
    const asha = row("Asha");
    fireEvent.click(asha);
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    expect(screen.getByText("Customer Message")).toBeInTheDocument();
    expect(screen.getByText(/Created:/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reply" })).toBeInTheDocument();
    fireEvent.click(asha);
    expect(screen.queryByText("Customer Message")).toBeNull();
  });

  it("shows the response and its time for a resolved ticket, and no Reply button", async () => {
    await open();
    fireEvent.click(row("Meena"));
    expect(screen.getByText("Sorted it out")).toBeInTheDocument();
    expect(screen.getByText(/Responded:/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  });

  it("closed tickets cannot be replied to, even a rejected one", async () => {
    await open();
    fireEvent.click(row("Kiran"));
    expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  });

  it("keeps working when the tickets cannot be loaded", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupApi({ tickets: new Error("500") });
    renderPage();
    await loaded();
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect((await screen.findAllByText("No tickets available")).length).toBe(2);
    err.mockRestore();
  });

  describe("replying", () => {
    const openReply = async () => {
      await open();
      fireEvent.click(row("Asha"));
      fireEvent.click(screen.getByRole("button", { name: "Reply" }));
      await screen.findByText("Respond to Ticket");
    };

    it("opens a dialog with the customer's message, a status choice and a response box", async () => {
      await openReply();
      expect(screen.getByText("Provide an update or resolution for this request")).toBeInTheDocument();
      expect(screen.getAllByText("My order arrived damaged").length).toBeGreaterThan(1);
      expect(screen.getByRole("combobox")).toHaveValue("IN_PROGRESS");
      expect(screen.getByPlaceholderText("Write a clear and helpful response...")).toHaveValue("");
    });

    it("sends the status and response, closes the dialog and reloads the tickets", async () => {
      api.patch.mockResolvedValueOnce({ data: {} });
      await openReply();
      fireEvent.change(screen.getByRole("combobox"), { target: { value: "RESOLVED" } });
      fireEvent.change(screen.getByPlaceholderText("Write a clear and helpful response..."), { target: { value: "Refund issued" } });
      const before = api.get.mock.calls.filter((c) => c[0] === "/api/owner/support/ABC123").length;
      fireEvent.click(screen.getByRole("button", { name: "Submit Response" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/api/owner/support/1/respond", { status: "RESOLVED", response: "Refund issued" }));
      await waitFor(() => expect(screen.queryByText("Respond to Ticket")).toBeNull());
      await waitFor(() => expect(api.get.mock.calls.filter((c) => c[0] === "/api/owner/support/ABC123").length).toBeGreaterThan(before));
    });

    it("Cancel and the ✕ close the dialog without sending", async () => {
      await openReply();
      fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
      expect(screen.queryByText("Respond to Ticket")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Reply" }));
      fireEvent.click(screen.getByText("✕"));
      expect(screen.queryByText("Respond to Ticket")).toBeNull();
      expect(api.patch).not.toHaveBeenCalled();
    });

    it("lets the owner send an empty response", async () => {
      api.patch.mockResolvedValueOnce({ data: {} });
      await openReply();
      fireEvent.click(screen.getByRole("button", { name: "Submit Response" }));
      await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/api/owner/support/1/respond", { status: "IN_PROGRESS", response: "" }));
    });

    // FIXED (was a known issue): the dialog's own "submitting" flag is never switched on, so the button is never disabled and never says "Submitting...".
    it("disables the button and shows 'Submitting...' while sending", async () => {
      api.patch.mockReturnValueOnce(new Promise(() => {}));
      await openReply();
      fireEvent.click(screen.getByRole("button", { name: "Submit Response" }));
      await act(async () => {});
      expect(screen.getByRole("button", { name: "Submitting..." })).toBeDisabled();
    });

    // FIXED (was a known issue): when sending fails nothing tells the owner; the dialog just stays open.
    it("tells the owner when sending the response fails", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      api.patch.mockRejectedValueOnce(new Error("500"));
      await openReply();
      fireEvent.click(screen.getByRole("button", { name: "Submit Response" }));
      await waitFor(() => expect(err).toHaveBeenCalled());
      expect(screen.getByText(/failed|error|try again/i)).toBeInTheDocument();
      err.mockRestore();
    });

    it("keeps the dialog open when sending fails", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      api.patch.mockRejectedValueOnce(new Error("500"));
      await openReply();
      fireEvent.click(screen.getByRole("button", { name: "Submit Response" }));
      await waitFor(() => expect(err).toHaveBeenCalled());
      expect(screen.getByText("Respond to Ticket")).toBeInTheDocument();
      err.mockRestore();
    });
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSupportPage - Admin Support (module 21)", () => {
  const openAdmin = async () => {
    renderPage();
    await loaded();
    fireEvent.click(screen.getByRole("button", { name: "Admin Support" }));
    await screen.findByText("Raise a Support Ticket");
    await waitFor(() => expect(screen.queryByText("Loading...")).toBeNull());
  };

  it("shows the raise-ticket form with four issue types", async () => {
    await openAdmin();
    expect(screen.getByText("Tell us what’s wrong — our team will respond quickly")).toBeInTheDocument();
    ["Complaint", "Query", "Refund", "Suggestion"].forEach((t) => expect(screen.getByText(t)).toBeInTheDocument());
    expect(screen.getByPlaceholderText("Describe your issue in detail...")).toBeInTheDocument();
  });

  it("lists only the owner's own tickets, split into open and closed", async () => {
    await openAdmin();
    const openSec = within(screen.getAllByText("Open Tickets", { selector: "h4" })[0].closest("div.rounded-2xl"));
    expect(openSec.getByText("How do I upgrade")).toBeInTheDocument();
    const closedSec = within(screen.getAllByText("Closed Tickets", { selector: "h4" })[0].closest("div.rounded-2xl"));
    expect(closedSec.getByText("Refund of fee")).toBeInTheDocument();
    expect(screen.queryByText("My order arrived damaged")).toBeNull();
  });

  it("shows empty messages when the owner has no tickets", async () => {
    setupApi({ tickets: [] });
    await openAdmin();
    expect(screen.getByText("No open tickets")).toBeInTheDocument();
    expect(screen.getByText("No closed tickets")).toBeInTheDocument();
  });

  it("expands a ticket to show its message, created time and the support response label", async () => {
    await openAdmin();
    const openSec = within(screen.getAllByText("Open Tickets", { selector: "h4" })[0].closest("div.rounded-2xl"));
    fireEvent.click(openSec.getByText("How do I upgrade"));
    expect(screen.getAllByText("How do I upgrade").length).toBeGreaterThan(1);
    expect(screen.getByText(/Created:/)).toBeInTheDocument();
    const closedSec = within(screen.getAllByText("Closed Tickets", { selector: "h4" })[0].closest("div.rounded-2xl"));
    fireEvent.click(closedSec.getByText("Refund of fee"));
    expect(screen.getByText("Resolution")).toBeInTheDocument();
    expect(screen.getByText("Refunded")).toBeInTheDocument();
  });

  it("asks for an issue type and message before sending", async () => {
    await openAdmin();
    fireEvent.click(screen.getByRole("button", { name: "Submit Ticket" }));
    expect(window.alert).toHaveBeenCalledWith("Please select issue type and enter message");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("requires the message even when a type is chosen", async () => {
    await openAdmin();
    fireEvent.click(document.querySelector('[data-option="QUERY"]'));
    fireEvent.click(screen.getByRole("button", { name: "Submit Ticket" }));
    expect(window.alert).toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends the ticket, clears the form and reloads the list", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openAdmin();
    fireEvent.click(document.querySelector('[data-option="REFUND"]'));
    fireEvent.change(screen.getByPlaceholderText("Describe your issue in detail..."), { target: { value: "Please refund my plan fee" } });
    const before = api.get.mock.calls.filter((c) => c[0] === "/api/owner/support/ABC123").length;
    fireEvent.click(screen.getByRole("button", { name: "Submit Ticket" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/api/owner/support/raise", { issueType: "REFUND", message: "Please refund my plan fee" }));
    await waitFor(() => expect(screen.getByPlaceholderText("Describe your issue in detail...")).toHaveValue(""));
    await waitFor(() => expect(api.get.mock.calls.filter((c) => c[0] === "/api/owner/support/ABC123").length).toBeGreaterThan(before));
  });

  it("shows a loading state while tickets reload", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    await openAdmin();
    fireEvent.click(document.querySelector('[data-option="QUERY"]'));
    fireEvent.change(screen.getByPlaceholderText("Describe your issue in detail..."), { target: { value: "Help" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Ticket" }));
    expect(await screen.findByRole("button", { name: "Submitting..." })).toBeDisabled();
  });

  // FIXED (was a known issue): after raising a ticket the owner gets no confirmation and nothing is shown if it fails.
  it("confirms to the owner that the ticket was raised", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openAdmin();
    fireEvent.click(document.querySelector('[data-option="QUERY"]'));
    fireEvent.change(screen.getByPlaceholderText("Describe your issue in detail..."), { target: { value: "Help" } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Ticket" }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(window.alert).toHaveBeenCalled();
  });
});

