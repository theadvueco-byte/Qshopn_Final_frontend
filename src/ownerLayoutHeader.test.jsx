import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, renderHook } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import i18n from "@/i18n";
import api from "@/lib/axios";
import { queryClient as appQueryClient } from "@/lib/queryClient";
import DashboardHeader from "@/components/ownerdashboard/DashHeader";
import DashboardLoader from "@/components/ownerdashboard/DashboardLoader";
import { LockedCard } from "@/components/LockedCard";
import OwnerLayout from "@/pages/dashboard/OwnerLayout";
import useFeatures from "@/components/useFeatures";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

const shopRow = {
  shopName: "My Cool Shop",
  category: "Grocery",
  active: true,
  publicCode: "ABC123",
  city: "Chennai",
  shopLogoUrl: "https://cdn.test/logo.png",
  gpsLocation: "13.08,80.27",
};

let shopResult;
let notificationsResult;
function setupApi({ shops = [shopRow], notifications = [] } = {}) {
  shopResult = () => Promise.resolve({ data: shops });
  notificationsResult = () => Promise.resolve({ data: notifications });
  api.get.mockImplementation((url) => {
    if (url === "/owner/shop") return shopResult();
    if (url === "/owner/notifications") return notificationsResult();
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function Probe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function renderHeader(path = "/owner/home") {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="*" element={<><DashboardHeader /><Probe /></>} />
      </Routes>
    </MemoryRouter>
  );
}

const menuButton = (c) => Array.from(c.querySelectorAll("button")).find((b) => b.querySelector("svg.lucide-menu, svg.lucide-x") && !b.querySelector("svg.lucide-bell") && b.className.includes("border p-2"));
const bellButton = (c) => Array.from(c.querySelectorAll("button")).find((b) => b.querySelector("svg.lucide-bell, svg.lucide-x") && b.className.includes("relative rounded-lg p-2"));
// the category appears in the header and in the mobile sidebar
const shopLoaded = () => screen.findAllByText("Grocery");

beforeEach(async () => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fullName", "Asha Kumar");
  localStorage.setItem("email", "asha@example.com");
  await i18n.changeLanguage("en");
  setupApi();
});

afterEach(async () => {
  await i18n.changeLanguage("en");
});

/* ------------------------------------------------------------------ */
describe("DashboardHeader - shop information", () => {
  it("loads the owner's shop and notifications when it opens", async () => {
    renderHeader();
    await shopLoaded();
    expect(api.get).toHaveBeenCalledWith("/owner/shop");
    expect(api.get).toHaveBeenCalledWith("/owner/notifications");
  });

  it("shows the shop name, category, city, logo and an active badge", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    const header = within(container.querySelector("header"));
    expect(header.getByText("My Cool Shop")).toBeInTheDocument();
    expect(screen.getByText("Shop Active")).toBeInTheDocument();
    expect(header.getByText("Chennai")).toBeInTheDocument();
    expect(container.querySelector("header img")).toHaveAttribute("src", "https://cdn.test/logo.png");
  });

  it("shows 'Inactive' for a shop that is not active", async () => {
    setupApi({ shops: [{ ...shopRow, active: false }] });
    renderHeader();
    expect(await screen.findByText("Inactive")).toBeInTheDocument();
  });

  it("uses a placeholder logo when the shop has none", async () => {
    setupApi({ shops: [{ ...shopRow, shopLogoUrl: null }] });
    const { container } = renderHeader();
    await shopLoaded();
    expect(container.querySelector("header img")).toHaveAttribute("src", "/placeholder-logo.png");
  });

  it("shows 'Loading...' placeholders until the shop arrives", async () => {
    shopResult = () => new Promise(() => {});
    renderHeader();
    expect(screen.getAllByText("Loading...").length).toBeGreaterThan(0);
    expect(screen.getByText("Loading location...")).toBeInTheDocument();
  });

  it("falls back to 'Shop' and 'Location unavailable' when the owner has no shop", async () => {
    setupApi({ shops: [] });
    renderHeader();
    await waitFor(() => expect(screen.getByText("Location unavailable")).toBeInTheDocument());
    expect(screen.getAllByText("Shop").length).toBeGreaterThan(0);
    expect(screen.queryByText("Shop Active")).toBeNull();
  });

  it("keeps working when the shop request fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    shopResult = () => Promise.reject(new Error("500"));
    renderHeader();
    await waitFor(() => expect(screen.getByText("Location unavailable")).toBeInTheDocument());
    err.mockRestore();
  });

  it("uses only the first shop returned", async () => {
    setupApi({ shops: [shopRow, { ...shopRow, shopName: "Second Shop", category: "Other" }] });
    renderHeader();
    await shopLoaded();
    expect(screen.queryByText("Second Shop")).toBeNull();
  });

  it("remembers the shop for other pages", async () => {
    renderHeader();
    await shopLoaded();
    expect(sessionStorage.getItem("shopName")).toBe("My Cool Shop");
    expect(JSON.parse(sessionStorage.getItem("ownerShopCache"))).toMatchObject({ name: "My Cool Shop", publicCode: "ABC123" });
    expect(localStorage.getItem("shopCode")).toBe("ABC123");
  });

  it("shows the cached shop immediately without a loading state", async () => {
    sessionStorage.setItem("ownerShopCache", JSON.stringify({ name: "Cached Shop", category: "Bakery", active: true, location: "Madurai" }));
    shopResult = () => new Promise(() => {});
    const { container } = renderHeader();
    expect(within(container.querySelector("header")).getByText("Cached Shop")).toBeInTheDocument();
    expect(screen.queryByText("Loading...")).toBeNull();
  });

  it("ignores a corrupted shop cache", async () => {
    sessionStorage.setItem("ownerShopCache", "{bad");
    renderHeader();
    await shopLoaded();
  });

  it("links the location to Google Maps in a new tab", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    const link = within(container.querySelector("header")).getByText("Chennai").closest("a");
    expect(link).toHaveAttribute("href", "https://www.google.com/maps?q=13.08,80.27");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
  });

  // FIXED (was a known issue): the logo's alt text reads the wrong field (shopName instead of name), so it is always "Shop Logo".
  it("describes the logo with the shop's name", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    expect(container.querySelector("header img")).toHaveAttribute("alt", "My Cool Shop Logo");
  });

  // FIXED (was a known issue): when the shop has no GPS location the map link points at "q=undefined".
  it("does not link to a map when the shop has no GPS location", async () => {
    setupApi({ shops: [{ ...shopRow, gpsLocation: undefined }] });
    renderHeader();
    await shopLoaded();
    expect(screen.getAllByText("Chennai")[0].closest("a").getAttribute("href")).not.toContain("undefined");
  });
});

/* ------------------------------------------------------------------ */
describe("DashboardHeader - owner details", () => {
  it("shows the owner's name, email and initial", async () => {
    renderHeader();
    await shopLoaded();
    expect(screen.getByText("Asha Kumar")).toBeInTheDocument();
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    expect(screen.getByText("A", { selector: "div.rounded-full" })).toBeInTheDocument();
  });

  it("shows 'U' when no owner name is stored", async () => {
    localStorage.removeItem("fullName");
    renderHeader();
    await shopLoaded();
    expect(screen.getByText("U", { selector: "div.rounded-full" })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("DashboardHeader - navigation menu", () => {
  const links = ["Home", "Inventory", "Orders", "Earnings", "Support", "Settings", "Subscription"];
  const hrefs = ["/owner/home", "/dashboard/inventory", "/dashboard/orders", "/dashboard/earnings", "/dashboard/support", "/dashboard/settings", "/dashboard/subscription"];

  it("is closed at first", async () => {
    renderHeader();
    await shopLoaded();
    expect(document.querySelector("header nav")).toBeNull();
  });

  it("opens with all seven links in the right order", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(menuButton(container));
    const nav = document.querySelector("header nav");
    const anchors = within(nav).getAllByRole("link");
    expect(anchors.map((a) => a.textContent)).toEqual(links);
    expect(anchors.map((a) => a.getAttribute("href"))).toEqual(hrefs);
  });

  it("also fills the mobile sidebar with the same links", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    const aside = container.querySelector("aside");
    expect(within(aside.querySelector("nav")).getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(hrefs);
  });

  it("highlights the link of the current page", async () => {
    const { container } = renderHeader("/dashboard/orders");
    await shopLoaded();
    fireEvent.click(menuButton(container));
    const nav = document.querySelector("header nav");
    expect(within(nav).getByText("Orders").className).toContain("text-primary");
    expect(within(nav).getByText("Home").className).not.toMatch(/(^|\s)text-primary(\s|$)/);
  });

  it("opens the chosen page and closes the menu", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(menuButton(container));
    fireEvent.click(within(document.querySelector("header nav")).getByText("Earnings"));
    expect(screen.getByTestId("location").textContent).toBe("/dashboard/earnings");
    expect(document.querySelector("header nav")).toBeNull();
  });

  it("closes again from the same button", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(menuButton(container));
    expect(document.querySelector("header nav")).not.toBeNull();
    fireEvent.click(menuButton(container));
    expect(document.querySelector("header nav")).toBeNull();
  });

  it("slides the mobile sidebar in and out and closes on the dark overlay", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    const aside = container.querySelector("aside");
    expect(aside.className).toContain("-translate-x-full");
    fireEvent.click(menuButton(container));
    expect(aside.className).toContain("translate-x-0");
    fireEvent.click(container.querySelector(".bg-black\\/40"));
    expect(aside.className).toContain("-translate-x-full");
  });

  it("switches the language between English and Tamil and remembers it", async () => {
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(menuButton(container));
    const nav = within(document.querySelector("header nav"));
    fireEvent.click(nav.getAllByRole("button").find((b) => /[஀-௿]/.test(b.textContent)));
    await waitFor(() => expect(i18n.language).toBe("ta"));
    expect(localStorage.getItem("lang")).toBe("ta");
    expect(document.querySelector("header nav")).toBeNull(); // menu closes after choosing
  });

  it("shows the labels in Tamil after switching", async () => {
    await i18n.changeLanguage("ta");
    const { container } = renderHeader();
    await waitFor(() => expect(container.querySelector("header")).not.toBeNull());
    fireEvent.click(menuButton(container));
    const anchors = within(document.querySelector("header nav")).getAllByRole("link");
    expect(anchors.map((a) => a.textContent)).not.toEqual(links);
    expect(anchors.every((a) => /[஀-௿]/.test(a.textContent))).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
describe("DashboardHeader - logout", () => {
  const doLogout = async () => {
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(menuButton(container));
    fireEvent.click(within(document.querySelector("header nav")).getByText("Logout"));
  };

  it("signs out on the server, clears local data and the query cache", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const clearSpy = vi.spyOn(appQueryClient, "clear");
    await doLogout();
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/auth/logout"));
    await waitFor(() => expect(localStorage.length).toBe(0));
    expect(sessionStorage.length).toBe(0);
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });

  it("still clears local data when the server cannot be reached", async () => {
    api.post.mockRejectedValueOnce(new Error("offline"));
    await doLogout();
    await waitFor(() => expect(localStorage.length).toBe(0));
    expect(sessionStorage.length).toBe(0);
  });

  it("also offers Logout in the mobile sidebar", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const { container } = renderHeader();
    await shopLoaded();
    fireEvent.click(within(container.querySelector("aside")).getByText("Logout"));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/auth/logout"));
  });
});

/* ------------------------------------------------------------------ */
describe("DashboardHeader - notifications", () => {
  const notes = [
    { id: 1, title: "Welcome", message: "Thanks for joining", sentBy: "Admin", read: false },
    { id: 2, title: "Reminder", message: "Renew your plan", read: true },
  ];
  const openPanel = async (list = notes) => {
    setupApi({ notifications: list });
    const utils = renderHeader();
    await shopLoaded();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/owner/notifications"));
    fireEvent.click(bellButton(utils.container));
    return utils;
  };

  it("is closed at first", async () => {
    renderHeader();
    await shopLoaded();
    expect(screen.queryByText("Notifications")).toBeNull();
  });

  it("shows an empty message when there are none", async () => {
    await openPanel([]);
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("No new notifications")).toBeInTheDocument();
    expect(screen.queryByText("Delete All")).toBeNull();
  });

  it("lists each notification with its sender, or 'System' when there is none", async () => {
    await openPanel();
    expect(screen.getByText("Welcome")).toBeInTheDocument();
    expect(screen.getByText("Thanks for joining")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("System")).toBeInTheDocument();
  });

  it("shows a red dot on the bell while something is unread", async () => {
    const { container } = await openPanel();
    expect(container.querySelector(".bg-red-500.animate-pulse")).not.toBeNull();
  });

  it("hides the red dot when everything has been read", async () => {
    const { container } = await openPanel([{ id: 2, title: "Reminder", message: "m", read: true }]);
    expect(container.querySelector(".bg-red-500.animate-pulse")).toBeNull();
  });

  // FIXED (was a known issue): the red dot reads `read` but the list highlight reads `unread`; an unread item is not highlighted.
  it("highlights unread notifications in the list", async () => {
    await openPanel([{ id: 1, title: "Welcome", message: "m", read: false }]);
    expect(screen.getByText("Welcome").closest("li").className).toContain("bg-blue-50");
  });

  it("deletes one notification", async () => {
    api.delete.mockResolvedValueOnce({ data: {} });
    await openPanel();
    fireEvent.click(screen.getAllByTitle("Delete Notifications")[0]);
    await waitFor(() => expect(screen.queryByText("Welcome")).toBeNull());
    expect(api.delete).toHaveBeenCalledWith("/owner/notifications/1");
    expect(screen.getByText("Reminder")).toBeInTheDocument();
  });

  it("keeps the notification when deleting fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.delete.mockRejectedValueOnce(new Error("500"));
    await openPanel();
    fireEvent.click(screen.getAllByTitle("Delete Notifications")[0]);
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByText("Welcome")).toBeInTheDocument();
    err.mockRestore();
  });

  it("Delete All clears them on the server and reloads the list", async () => {
    api.delete.mockResolvedValueOnce({ data: {} });
    await openPanel();
    setupApi({ notifications: [] });
    fireEvent.click(screen.getByText("Delete All"));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/owner/notifications/all"));
    await waitFor(() => expect(screen.getByText("No new notifications")).toBeInTheDocument());
  });

  it("shows 'Deleting...' and disables Delete All while it runs", async () => {
    api.delete.mockReturnValueOnce(new Promise(() => {}));
    await openPanel();
    fireEvent.click(screen.getByText("Delete All"));
    const btn = await screen.findByText("Deleting...");
    expect(btn.closest("button")).toBeDisabled();
  });

  it("closes the menu when the panel opens, and the panel when the menu opens", async () => {
    const { container } = await openPanel();
    fireEvent.click(menuButton(container));
    expect(screen.queryByText("Notifications")).toBeNull();
    expect(document.querySelector("header nav")).not.toBeNull();
    fireEvent.click(bellButton(container));
    expect(document.querySelector("header nav")).toBeNull();
    expect(screen.getByText("Notifications")).toBeInTheDocument();
  });

  it("closes from the same bell button", async () => {
    const { container } = await openPanel();
    fireEvent.click(bellButton(container));
    expect(screen.queryByText("Notifications")).toBeNull();
  });

  it("copes with a notifications request that fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    setupApi();
    notificationsResult = () => Promise.reject(new Error("500"));
    const { container } = renderHeader();
    await shopLoaded();
    await waitFor(() => expect(err).toHaveBeenCalled());
    fireEvent.click(bellButton(container));
    expect(screen.getByText("No new notifications")).toBeInTheDocument();
    err.mockRestore();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerLayout", () => {
  it("shows the header above the current page", async () => {
    render(
      <MemoryRouter initialEntries={["/owner/home"]}>
        <Routes>
          <Route element={<OwnerLayout />}>
            <Route path="/owner/home" element={<div>HOME PAGE</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText("HOME PAGE")).toBeInTheDocument();
    await shopLoaded();
    expect(document.querySelector("header")).not.toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("LockedCard", () => {
  const Where = () => <div data-testid="where">{useLocation().pathname}</div>;
  const renderCard = (props) =>
    render(
      <MemoryRouter initialEntries={["/dashboard/earnings"]}>
        <LockedCard {...props} />
        <Where />
      </MemoryRouter>
    );

  it("uses the default upgrade message", () => {
    renderCard({ title: "Earnings report" });
    expect(screen.getByText("Earnings report")).toBeInTheDocument();
    expect(screen.getByText("Upgrade to unlock this feature")).toBeInTheDocument();
  });

  it("shows a custom message", () => {
    renderCard({ title: "Reports", message: "Available on Pro" });
    expect(screen.getByText("Available on Pro")).toBeInTheDocument();
  });

  it("Upgrade Plan opens the subscription page", () => {
    renderCard({ title: "Reports" });
    fireEvent.click(screen.getByText("Upgrade Plan →"));
    expect(screen.getByTestId("where").textContent).toBe("/dashboard/subscription");
  });
});

describe("DashboardLoader", () => {
  it("shows the default label", () => {
    render(<DashboardLoader />);
    expect(screen.getByText("Loading...")).toBeInTheDocument();
    expect(screen.getByAltText("Qshopn")).toBeInTheDocument();
  });

  it("shows a custom label", () => {
    render(<DashboardLoader label="Loading orders..." />);
    expect(screen.getByText("Loading orders...")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("useFeatures", () => {
  const wrapper = ({ children }) => (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      {children}
    </QueryClientProvider>
  );

  it("loads the plan's features and answers hasFeature", async () => {
    api.get.mockResolvedValueOnce({ data: { features: ["ORDERS", "EARNINGS"] } });
    const { result } = renderHook(() => useFeatures(), { wrapper });
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(api.get).toHaveBeenCalledWith("/api/subscription/features");
    expect(result.current.features).toEqual(["ORDERS", "EARNINGS"]);
    expect(result.current.hasFeature("ORDERS")).toBe(true);
    expect(result.current.hasFeature("REPORTS")).toBe(false);
  });

  it("treats a response without features as an empty plan", async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    const { result } = renderHook(() => useFeatures(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.features).toEqual([]);
    expect(result.current.hasFeature("ORDERS")).toBe(false);
  });

  it("treats a failed request as no features", async () => {
    api.get.mockRejectedValueOnce(new Error("500"));
    const { result } = renderHook(() => useFeatures(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.features).toEqual([]);
    expect(result.current.hasFeature("ORDERS")).toBe(false);
  });
});


