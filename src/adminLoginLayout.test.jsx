import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import AdminLoginPage from "@/pages/admin/AdminLoginPage";
import AdminLayout from "@/pages/admin/AdminLayout";
import AdminSidebar from "@/components/adminshop/AdminSidebar";
import AdminHeader from "@/components/adminshop/AdminHeader";
import StatCard from "@/components/adminshop/StateCard";
import { queryClient } from "@/lib/queryClient";

vi.mock("@/lib/axios", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));
vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  return { default: toast, toast };
});

function Loc() {
  const l = useLocation();
  return <div data-testid="loc">{l.pathname}</div>;
}

const notes = [
  { id: 1, title: "New shop", message: "Shop A registered", createdAt: "2026-01-01T10:00:00Z", read: false, sourceType: "SHOP" },
  { id: 2, title: "Report filed", message: "Abuse report", createdAt: "2026-01-02T10:00:00Z", read: true, sourceType: "REPORT" },
];

const healthy = { data: { backend: "UP", database: "UP" } };

function mockApi({ notifications = notes, health = healthy } = {}) {
  api.get.mockImplementation((url) => {
    if (url === "/admin/notifications") return Promise.resolve({ data: notifications });
    if (url === "/health") return Promise.resolve(health);
    return Promise.resolve({ data: {} });
  });
  api.patch.mockResolvedValue({});
  api.delete.mockResolvedValue({});
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

/* ================================================================== */
/* MODULE 23 - Admin login                                             */
/* ================================================================== */
describe("AdminLoginPage", () => {
  const renderLogin = () =>
    render(
      <MemoryRouter initialEntries={["/admin/login"]}>
        <Routes>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<div>ADMIN HOME</div>} />
        </Routes>
      </MemoryRouter>
    );
  const email = () => document.querySelector('input[type="email"]');
  const pw = () => document.querySelector('input[placeholder="••••••••"]');
  const submit = () => fireEvent.click(screen.getByRole("button", { name: /Sign In to Admin|Signing in/ }));

  it("shows the Admin Portal sign-in screen", () => {
    renderLogin();
    expect(screen.getByText("Admin Portal")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Admin Sign In" })).toBeInTheDocument();
    expect(screen.getByText("Admin Email")).toBeInTheDocument();
    expect(email()).toHaveAttribute("placeholder", "admin@qshopn.com");
    expect(email()).toBeRequired();
    expect(pw()).toBeRequired();
    expect(screen.getByAltText("Qshopn")).toHaveAttribute("src", "/qshopn.png");
  });

  it("starts with the password hidden and the eye icon toggles it", () => {
    renderLogin();
    expect(pw()).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByLabelText("Show password"));
    expect(pw()).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByLabelText("Hide password"));
    expect(pw()).toHaveAttribute("type", "password");
  });

  it("trims and lower-cases the email but sends the password as typed", async () => {
    api.post.mockResolvedValue({ data: { role: "ADMIN", fullName: "Boss" } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "  Admin@Qshopn.COM " } });
    fireEvent.change(pw(), { target: { value: " Pass 1 " } });
    fireEvent.submit(email().closest("form"));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post).toHaveBeenCalledWith("/auth/admin/login", { email: "admin@qshopn.com", password: " Pass 1 " });
  });

  it("on success stores role, email, name, clears token and opens /admin", async () => {
    localStorage.setItem("token", "old");
    api.post.mockResolvedValue({ data: { role: "ADMIN", fullName: "Boss" } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    expect(await screen.findByText("ADMIN HOME")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("role")).toBe("ADMIN");
    expect(localStorage.getItem("email")).toBe("a@q.com");
    expect(localStorage.getItem("fullName")).toBe("Boss");
    expect(toast.success).toHaveBeenCalledWith("Welcome Admin!");
  });

  it("does not store a name when the server sends none", async () => {
    api.post.mockResolvedValue({ data: { role: "ADMIN" } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    await screen.findByText("ADMIN HOME");
    expect(localStorage.getItem("fullName")).toBeNull();
  });

  it("refuses a non-admin account and stays on the page", async () => {
    api.post.mockResolvedValue({ data: { role: "OWNER", fullName: "Shop Owner" } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "o@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    expect(await screen.findByText("Access denied. Admin credentials required.")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Access denied");
    expect(localStorage.getItem("role")).toBeNull();
    expect(screen.queryByText("ADMIN HOME")).toBeNull();
    expect(screen.getByRole("button", { name: "Sign In to Admin" })).toBeEnabled();
  });

  // FIXED (was a known issue): when a non-admin signs in here, the server has already set the session cookie.
  // The page only hides the result and never calls /auth/logout.
  it("ends the server session of a non-admin account that was refused", async () => {
    api.post.mockResolvedValue({ data: { role: "OWNER" } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "o@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    await screen.findByText("Access denied. Admin credentials required.");
    expect(api.post).toHaveBeenCalledWith("/auth/logout");
  });

  it("shows the server message when the login fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValue({ response: { data: { message: "Bad credentials" } } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    expect(await screen.findByText("Bad credentials")).toBeInTheDocument();
    expect(toast.error).toHaveBeenCalledWith("Admin login failed");
  });

  it("shows a default message when the server gives none (network error)", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValue(new Error("Network Error"));
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    expect(await screen.findByText("Invalid admin credentials. Please try again.")).toBeInTheDocument();
  });

  it("disables the button with 'Signing in...' while waiting", async () => {
    let resolve;
    api.post.mockReturnValue(new Promise((r) => (resolve = r)));
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    const btn = await screen.findByRole("button", { name: "Signing in..." });
    expect(btn).toBeDisabled();
    await act(async () => resolve({ data: { role: "ADMIN" } }));
  });

  it("clears the previous error when the form is submitted again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({ response: { data: { message: "Bad credentials" } } });
    renderLogin();
    fireEvent.change(email(), { target: { value: "a@q.com" } });
    fireEvent.change(pw(), { target: { value: "x" } });
    fireEvent.submit(email().closest("form"));
    await screen.findByText("Bad credentials");
    api.post.mockResolvedValueOnce({ data: { role: "ADMIN" } });
    fireEvent.submit(email().closest("form"));
    await screen.findByText("ADMIN HOME");
    expect(screen.queryByText("Bad credentials")).toBeNull();
  });

  // FIXED (was a known issue): there is no "Forgot password" link, so an admin who forgets the password has no way to reset it here.
  it("offers a forgot password option", () => {
    renderLogin();
    expect(screen.getByText(/forgot password/i)).toBeInTheDocument();
  });
});

/* ================================================================== */
/* MODULE 24 - Admin layout, sidebar, header                           */
/* ================================================================== */
describe("StatCard (admin)", () => {
  it("shows the title and the value", () => {
    render(<StatCard title="Total Shops" value={42} />);
    expect(screen.getByText("Total Shops")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });
  it("shows a zero value (not blank)", () => {
    render(<StatCard title="Pending" value={0} />);
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("AdminSidebar", () => {
  const renderSidebar = (props = {}, path = "/admin") =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <AdminSidebar isOpen mobileOpen={false} onClose={vi.fn()} {...props} />
        <Loc />
      </MemoryRouter>
    );

  it("lists the nine admin pages with the right links", () => {
    renderSidebar();
    const expected = {
      Overview: "/admin",
      Shops: "/admin/shops",
      Verifications: "/admin/verifications",
      "Orders (Read-only)": "/admin/orders",
      Subscriptions: "/admin/subscriptions",
      "Reports & Abuse": "/admin/reports",
      Supports: "/admin/users",
      "Subscriptions History": "/admin/settings",
      Analytics: "/admin/analytics",
    };
    Object.entries(expected).forEach(([label, href]) => {
      expect(screen.getByText(label).closest("a")).toHaveAttribute("href", href);
    });
    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
    expect(screen.getByText("Trust & Safety")).toBeInTheDocument();
    expect(screen.getByText("All admin actions are logged")).toBeInTheDocument();
  });

  it("highlights the current page only", () => {
    renderSidebar({}, "/admin/shops");
    expect(screen.getByText("Shops").closest("a").className).toContain("bg-blue-100");
    expect(screen.getByText("Overview").closest("a").className).not.toContain("bg-blue-100");
  });

  // FIXED (was a known issue): the highlight uses an exact path match, so on a shop's detail page (/admin/shops/ABC) no menu item is highlighted.
  it("keeps 'Shops' highlighted on a shop details page", () => {
    renderSidebar({}, "/admin/shops/ABC123");
    expect(screen.getByText("Shops").closest("a").className).toContain("bg-blue-100");
  });

  it("hides the labels, title and footer when collapsed but keeps the icons as links", () => {
    renderSidebar({ isOpen: false });
    expect(screen.queryByText("Shops")).toBeNull();
    expect(screen.queryByText("Platform Admin")).toBeNull();
    expect(screen.queryByText("All admin actions are logged")).toBeNull();
    expect(screen.queryByText("Logout")).toBeNull();
    expect(document.querySelectorAll("nav a")).toHaveLength(9);
  });

  it("is 64 wide when open and 20 wide when collapsed", () => {
    const { rerender } = renderSidebar();
    expect(document.querySelector("aside").className).toContain("w-64");
    rerender(
      <MemoryRouter>
        <AdminSidebar isOpen={false} mobileOpen={false} onClose={vi.fn()} />
      </MemoryRouter>
    );
    expect(document.querySelector("aside").className).toContain("w-20");
  });

  it("slides in on phones only when the mobile menu is open, with a dark overlay that closes it", () => {
    const onClose = vi.fn();
    const { container, rerender } = renderSidebar({ onClose });
    expect(document.querySelector("aside").className).toContain("-translate-x-full");
    expect(container.querySelector(".bg-black\\/40")).toBeNull();
    rerender(
      <MemoryRouter>
        <AdminSidebar isOpen mobileOpen onClose={onClose} />
      </MemoryRouter>
    );
    expect(document.querySelector("aside").className).toContain("translate-x-0");
    fireEvent.click(document.querySelector(".bg-black\\/40"));
    expect(onClose).toHaveBeenCalled();
  });

  it("closes from the X button", () => {
    const onClose = vi.fn();
    renderSidebar({ onClose });
    fireEvent.click(document.querySelector("button.md\\:hidden"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("logout calls the API, clears the saved login, empties the cache and opens /admin/login", async () => {
    api.post.mockResolvedValue({});
    const clear = vi.spyOn(queryClient, "clear");
    ["token", "role", "email", "fullName"].forEach((k) => localStorage.setItem(k, "x"));
    renderSidebar();
    fireEvent.click(screen.getByText("Logout"));
    await waitFor(() => expect(screen.getByTestId("loc")).toHaveTextContent("/admin/login"));
    expect(api.post).toHaveBeenCalledWith("/auth/logout");
    ["token", "role", "email", "fullName"].forEach((k) => expect(localStorage.getItem(k)).toBeNull());
    expect(clear).toHaveBeenCalled();
  });

  it("logs out locally even when the server call fails", async () => {
    api.post.mockRejectedValue(new Error("offline"));
    localStorage.setItem("role", "ADMIN");
    renderSidebar();
    fireEvent.click(screen.getByText("Logout"));
    await waitFor(() => expect(screen.getByTestId("loc")).toHaveTextContent("/admin/login"));
    expect(localStorage.getItem("role")).toBeNull();
  });

  // OBSERVATION: the web addresses do not match the menu names ("Supports" is /admin/users and
  // "Subscriptions History" is /admin/settings), left over from older pages. This records the current addresses.
  it("sends 'Supports' to /admin/users and 'Subscriptions History' to /admin/settings", () => {
    renderSidebar();
    expect(screen.getByText("Supports").closest("a")).toHaveAttribute("href", "/admin/users");
    expect(screen.getByText("Subscriptions History").closest("a")).toHaveAttribute("href", "/admin/settings");
  });
});

describe("AdminHeader", () => {
  const renderHeader = (props = {}) =>
    render(<AdminHeader isOpen onToggleSidebar={vi.fn()} onMobileMenu={vi.fn()} {...props} />);
  const bell = () => document.querySelectorAll("header button")[1];

  it("shows the title, the admin profile and the clock", async () => {
    mockApi();
    renderHeader();
    expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Platform Trust & Safety")).toBeInTheDocument();
    expect(screen.getByText("Platform Admin")).toBeInTheDocument();
    expect(screen.getByText("Super Admin")).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/health"));
  });

  // FIXED (was a known issue): the name and role in the header are fixed text. The signed-in admin's name saved at login is not used.
  it("shows the name of the signed-in admin", async () => {
    mockApi();
    localStorage.setItem("fullName", "Priya Admin");
    renderHeader();
    expect(await screen.findByText("Priya Admin")).toBeInTheDocument();
  });

  it("shows 'Checking...' first, then Healthy for backend and database", async () => {
    mockApi();
    renderHeader();
    expect(screen.getByText("Backend Checking...")).toBeInTheDocument();
    expect(screen.getByText("Database Checking...")).toBeInTheDocument();
    expect(await screen.findByText("Backend Healthy")).toHaveClass("text-green-600");
    expect(screen.getByText("Database Healthy")).toHaveClass("text-green-600");
  });

  it("shows each part's own state (backend up, database down)", async () => {
    mockApi({ health: { data: { backend: "UP", database: "DOWN" } } });
    renderHeader();
    expect(await screen.findByText("Backend Healthy")).toBeInTheDocument();
    expect(screen.getByText("Database Down")).toHaveClass("text-red-600");
  });

  it("shows both as Down when the health check fails", async () => {
    mockApi();
    api.get.mockImplementation((url) =>
      url === "/health" ? Promise.reject(new Error("x")) : Promise.resolve({ data: [] })
    );
    renderHeader();
    expect(await screen.findByText("Backend Down")).toBeInTheDocument();
    expect(screen.getByText("Database Down")).toBeInTheDocument();
  });

  it("shows the number of unread notifications on the bell", async () => {
    mockApi();
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
  });

  it("hides the badge when everything is read or the list is empty", async () => {
    mockApi({ notifications: [] });
    renderHeader();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/admin/notifications"));
    expect(bell().querySelector("span")).toBeNull();
  });

  it("opens the notification panel with titles, messages, source tags and read ticks", async () => {
    mockApi();
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("New shop")).toBeInTheDocument();
    expect(screen.getByText("Shop A registered")).toBeInTheDocument();
    expect(screen.getByText("SHOP")).toBeInTheDocument();
    expect(screen.getByText("REPORT")).toBeInTheDocument();
    expect(document.querySelectorAll("svg.text-green-500")).toHaveLength(1);
    fireEvent.click(bell());
    expect(screen.queryByText("Notifications")).toBeNull();
  });

  it("says 'No notifications' and has no Delete All when empty", async () => {
    mockApi({ notifications: [] });
    renderHeader();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith("/admin/notifications"));
    fireEvent.click(bell());
    expect(screen.getByText("No notifications")).toBeInTheDocument();
    expect(screen.queryByText("Delete All")).toBeNull();
  });

  it("marks a notification read when its title is clicked and reloads the list", async () => {
    mockApi();
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    const before = api.get.mock.calls.filter((c) => c[0] === "/admin/notifications").length;
    fireEvent.click(screen.getByText("New shop"));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/admin/notifications/1/read"));
    await waitFor(() =>
      expect(api.get.mock.calls.filter((c) => c[0] === "/admin/notifications").length).toBeGreaterThan(before)
    );
  });

  it("deletes one notification with the bin icon", async () => {
    mockApi();
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    const row = screen.getByText("New shop").closest("div.relative");
    fireEvent.click(row.querySelector("svg.text-red-400"));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/admin/notifications/1"));
  });

  it("Delete All calls the bulk endpoint", async () => {
    mockApi();
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    fireEvent.click(screen.getByText("Delete All"));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/admin/notifications/all"));
  });

  it("shows 'Deleting...' and blocks a second click while Delete All runs", async () => {
    mockApi();
    let done;
    api.delete.mockReturnValue(new Promise((r) => (done = r)));
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    fireEvent.click(screen.getByText("Delete All"));
    const btn = await screen.findByText("Deleting...");
    expect(btn).toBeDisabled();
    await act(async () => done({}));
    await waitFor(() => expect(screen.queryByText("Deleting...")).toBeNull());
  });

  it("keeps working when a notification call fails (error is only logged)", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    mockApi();
    api.patch.mockRejectedValue(new Error("x"));
    renderHeader();
    await waitFor(() => expect(bell()).toHaveTextContent("1"));
    fireEvent.click(bell());
    fireEvent.click(screen.getByText("New shop"));
    await waitFor(() => expect(err).toHaveBeenCalled());
    expect(screen.getByText("Notifications")).toBeInTheDocument();
  });

  it("the menu button opens the sidebar on desktop and the mobile menu on phones", () => {
    mockApi();
    const onToggleSidebar = vi.fn();
    const onMobileMenu = vi.fn();
    renderHeader({ onToggleSidebar, onMobileMenu });
    const btn = document.querySelectorAll("header button")[0];
    window.innerWidth = 1280;
    fireEvent.click(btn);
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    window.innerWidth = 500;
    fireEvent.click(btn);
    expect(onMobileMenu).toHaveBeenCalledTimes(1);
    window.innerWidth = 1024;
  });

  describe("auto refresh", () => {
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("reloads notifications every 5 seconds and the health every 30 seconds", async () => {
      mockApi();
      renderHeader();
      const count = (u) => api.get.mock.calls.filter((c) => c[0] === u).length;
      await act(async () => {});
      expect(count("/admin/notifications")).toBe(1);
      expect(count("/health")).toBe(1);
      await act(async () => vi.advanceTimersByTime(5000));
      expect(count("/admin/notifications")).toBe(2);
      await act(async () => vi.advanceTimersByTime(25000));
      expect(count("/admin/notifications")).toBe(7);
      expect(count("/health")).toBe(2);
    });

    it("stops refreshing after the header is removed", async () => {
      mockApi();
      const { unmount } = renderHeader();
      await act(async () => {});
      unmount();
      const n = api.get.mock.calls.length;
      await act(async () => vi.advanceTimersByTime(60000));
      expect(api.get.mock.calls.length).toBe(n);
    });
  });
});

describe("AdminLayout", () => {
  const renderLayout = () => {
    mockApi();
    return render(
      <MemoryRouter initialEntries={["/admin/page"]}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="page" element={<div>CHILD PAGE</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  };

  it("shows the sidebar, header and the current page", async () => {
    renderLayout();
    expect(screen.getByText("CHILD PAGE")).toBeInTheDocument();
    expect(screen.getByText("Admin Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Overview")).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });

  it("collapses and reopens the sidebar from the header button on desktop", async () => {
    renderLayout();
    window.innerWidth = 1280;
    const main = document.querySelector("main");
    expect(main.className).toContain("md:ml-64");
    fireEvent.click(document.querySelectorAll("header button")[0]);
    expect(main.className).toContain("md:ml-20");
    expect(screen.queryByText("Overview")).toBeNull();
    fireEvent.click(document.querySelectorAll("header button")[0]);
    expect(main.className).toContain("md:ml-64");
    expect(screen.getByText("Overview")).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });

  it("opens the mobile sidebar from the header on a phone and closes it with the X", async () => {
    renderLayout();
    window.innerWidth = 500;
    fireEvent.click(document.querySelectorAll("header button")[0]);
    expect(document.querySelector("aside").className).toContain("translate-x-0");
    fireEvent.click(document.querySelector("button.md\\:hidden"));
    expect(document.querySelector("aside").className).toContain("-translate-x-full");
    window.innerWidth = 1024;
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });
});
