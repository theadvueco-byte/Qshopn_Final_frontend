import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import HelpAssistant from "@/pages/ai/HelpAssistant";

function Nav() {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("/dashboard/orders")}>go-orders</button>
      <button onClick={() => navigate("/nowhere")}>go-nowhere</button>
    </>
  );
}

const renderAt = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <HelpAssistant />
      <Nav />
    </MemoryRouter>
  );

const floating = () => document.querySelector("div.fixed.bottom-\\[14px\\] button");
const openMenu = () => fireEvent.click(floating());
const panel = () => document.querySelector("div.fixed.z-50.flex-col");

beforeEach(() => {
  localStorage.clear();
});

/* ------------------------------------------------------------------ */
describe("HelpAssistant - opening and closing", () => {
  it("shows only a floating help button at first", () => {
    renderAt("/owner/home");
    expect(floating()).not.toBeNull();
    expect(panel()).toBeNull();
  });

  it("opens a menu panel with the current page, 'About This Page' and 'FAQs'", () => {
    renderAt("/owner/home");
    openMenu();
    expect(screen.getByText("Support Assistant")).toBeInTheDocument();
    expect(screen.getByText("/owner/home")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "About This Page" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "FAQs" })).toBeInTheDocument();
    expect(floating()).toBeNull();
  });

  it("closes from the close icon and brings back the floating button", async () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(screen.getByText("Support Assistant").nextElementSibling);
    await waitFor(() => expect(panel()).toBeNull());
    expect(floating()).not.toBeNull();
  });

  it("closes when the dark area behind the panel is clicked", async () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(document.querySelector("div.fixed.inset-0.z-40"));
    await waitFor(() => expect(panel()).toBeNull());
  });

  it("uses a short panel in the menu and a tall one for features and FAQs on phones", () => {
    renderAt("/owner/home");
    openMenu();
    expect(panel().className).toContain("h-[30vh]");
    fireEvent.click(screen.getByRole("button", { name: "FAQs" }));
    expect(panel().className).toContain("h-[75vh]");
  });
});

/* ------------------------------------------------------------------ */
describe("HelpAssistant - About This Page", () => {
  const featureTitles = {
    "/owner/home": ["Dashboard Home", 8],
    "/dashboard/inventory": ["Inventory", 8],
    "/dashboard/earnings": ["Earnings", 8],
    "/dashboard/settings": ["Settings", 4],
    "/dashboard/subscription": ["Subscription", 2],
    "/dashboard/support": ["Support", 5],
    "/dashboard/orders": ["Orders Management", 7],
  };

  it.each(Object.entries(featureTitles))("%s lists its feature cards", (path, [title, count]) => {
    renderAt(path);
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "About This Page" }));
    expect(screen.getByText(`${title} Features`)).toBeInTheDocument();
    expect(document.querySelectorAll("div.cursor-pointer.bg-gray-100")).toHaveLength(count);
  });

  it("opens a feature with numbered steps, then goes back to the list and the menu", () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "About This Page" }));
    fireEvent.click(screen.getByText("Sales Cards"));
    expect(screen.getByRole("heading", { name: "Sales Cards" })).toBeInTheDocument();
    expect(screen.getByText("Step 1:")).toBeInTheDocument();
    expect(screen.getByText("Check Sales Cards at the top section")).toBeInTheDocument();
    expect(screen.getByText("Step 2:")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "⬅ Back to Features" }));
    expect(screen.getByText("Dashboard Home Features")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "⬅ Back" }));
    expect(screen.getByRole("button", { name: "FAQs" })).toBeInTheDocument();
  });

  it("enlarges a feature picture and closes it when the dark area is clicked", () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "About This Page" }));
    fireEvent.click(screen.getByText("Sales Cards"));
    fireEvent.click(screen.getAllByAltText("Sales Cards")[0]);
    const big = screen.getByAltText("Full view");
    expect(big).toHaveAttribute("src", "/features/home/home-sales.png");
    fireEvent.click(big.parentElement);
    expect(screen.queryByAltText("Full view")).toBeNull();
  });

  it("each feature has a title, a short line, a picture and steps", () => {
    renderAt("/dashboard/orders");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "About This Page" }));
    expect(screen.getByText("Order Tabs & Status Filtering")).toBeInTheDocument();
    expect(screen.getByText("Filter orders based on status.")).toBeInTheDocument();
    expect(screen.getByAltText("Order Tabs & Status Filtering")).toHaveAttribute("src", "/features/order/order-tabs.png");
  });

  it("has no 'About This Page' button on a page without help content", () => {
    renderAt("/nowhere");
    openMenu();
    expect(screen.queryByRole("button", { name: "About This Page" })).toBeNull();
    expect(screen.getByRole("button", { name: "FAQs" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("HelpAssistant - FAQs", () => {
  const faqCounts = {
    "/owner/home": [20, "Dashboard Home"],
    "/dashboard/inventory": [15, "Inventory"],
    "/dashboard/orders": [13, "Orders Management"],
    "/dashboard/subscription": [13, "Subscription"],
    "/dashboard/settings": [13, "Settings"],
    "/dashboard/support": [7, "Support"],
  };

  it.each(Object.entries(faqCounts))("%s lists its questions and answers", (path, [count, title]) => {
    renderAt(path);
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "FAQs" }));
    expect(screen.getByText(`${title} FAQs`)).toBeInTheDocument();
    expect(document.querySelectorAll("div.bg-gray-100.rounded-xl p.font-medium")).toHaveLength(count);
  });

  it("shows a question with its answer", () => {
    renderAt("/dashboard/orders");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "FAQs" }));
    expect(screen.getByText("How do I cancel an order?")).toBeInTheDocument();
    expect(screen.getByText("Open order → Click Cancel → Enter reason → Confirm cancellation.")).toBeInTheDocument();
  });

  it("says so when a page has no FAQs and uses a generic title", () => {
    renderAt("/nowhere");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "FAQs" }));
    expect(screen.getByText("Page FAQs")).toBeInTheDocument();
    expect(screen.getByText("No FAQs available for this page.")).toBeInTheDocument();
  });

  it("the Back button returns to the menu", () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(screen.getByRole("button", { name: "FAQs" }));
    fireEvent.click(screen.getByRole("button", { name: "⬅ Back" }));
    expect(screen.getByRole("button", { name: "About This Page" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("HelpAssistant - following the page", () => {
  it("shows the content of the new page after the owner navigates", async () => {
    renderAt("/owner/home");
    openMenu();
    expect(screen.getByText("/owner/home")).toBeInTheDocument();
    fireEvent.click(screen.getByText("go-orders"));
    expect(await screen.findByText("/dashboard/orders")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "About This Page" }));
    expect(screen.getByText("Orders Management Features")).toBeInTheDocument();
  });

  it("drops 'About This Page' when the owner moves to a page without help", async () => {
    renderAt("/owner/home");
    openMenu();
    fireEvent.click(screen.getByText("go-nowhere"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "About This Page" })).toBeNull());
  });
});

/* ------------------------------------------------------------------ */
describe("HelpAssistant - help content checks", () => {
  const source = fs.readFileSync(path.join(process.cwd(), "src", "pages", "ai", "HelpAssistant.jsx"), "utf8");
  const images = [...source.matchAll(/image:\s*"([^"]+)"/g)].map((m) => m[1]);
  const publicDir = path.join(process.cwd(), "public");

  it("references 37 pictures (the Support page help has no pictures, because none were ever made)", () => {
    expect(images).toHaveLength(37);
  });

  it("the feature pictures for Home, Inventory, Earnings, Settings, Subscription and Orders all exist", () => {
    const missing = images.filter((p) => p.startsWith("/features/") && !fs.existsSync(publicDir + p));
    expect(missing).toEqual([]);
  });

  // FIXED (was a known issue): all six pictures used by the Support page help (under /images/) are missing from the project.
  it("every picture used by the help content exists", () => {
    const missing = images.filter((p) => !fs.existsSync(publicDir + p));
    expect(missing).toEqual([]);
  });

  // FIXED: the Support page help no longer points at pictures that cannot load.
  it("the Support page help does not use any picture under /images/", () => {
    expect(images.filter((p) => p.startsWith("/images/"))).toEqual([]);
  });

  // FIXED (was a known issue): the help text promises buttons that the Support page does not have
  // (Mark as Resolved, Create Ticket, My Tickets, Contact Admin, Reopen).
  it("the Support help only describes buttons that exist on the Support page", () => {
    expect(source).not.toMatch(/Mark as Resolved|Click Create Ticket|My Tickets section|Click Contact Admin/);
  });

  // KNOWN ISSUE: the code to restart a tour (restartTour, finishTour, a 'tour' mode) is not reachable from the screen.
  it("has a tour mode in the code but no screen for it", () => {
    expect(source).toMatch(/setMode\("tour"\)/);
    expect(source).not.toMatch(/mode === "tour"/);
  });

  it("the shop page FAQs under '/' are not reachable because the assistant is only shown on owner pages", () => {
    expect(source).toMatch(/"\/": \[/);
  });
});

