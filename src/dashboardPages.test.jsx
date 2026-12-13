import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import DashboardLoader from "./components/ownerdashboard/DashboardLoader";
import AdminLoginPage from "./pages/admin/AdminLoginPage";
import { LockedCard } from "./components/LockedCard";
import api from "./lib/axios";

vi.mock("./lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

describe("Dashboard & Admin Pages", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("DashboardLoader renders Qshopn logo, wordmark, and label", () => {
    render(<DashboardLoader label="Loading dashboard..." />);
    expect(screen.getByAltText("Qshopn")).toBeInTheDocument();
    expect(screen.getByText("Qshopn")).toBeInTheDocument();
    expect(screen.getByText("Loading dashboard...")).toBeInTheDocument();
  });

  it("LockedCard renders title and upgrade message", () => {
    render(
      <MemoryRouter>
        <LockedCard title="Pro Analytics" message="Upgrade plan" />
      </MemoryRouter>
    );
    expect(screen.getByText("Pro Analytics")).toBeInTheDocument();
    expect(screen.getByText("Upgrade plan")).toBeInTheDocument();
  });

  it("AdminLoginPage submits credentials to /auth/admin/login", async () => {
    api.post.mockResolvedValueOnce({
      data: { role: "ADMIN", email: "admin@qshopn.com", fullName: "Admin" },
    });

    render(
      <MemoryRouter>
        <AdminLoginPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("admin@qshopn.com"), {
      target: { value: "admin@qshopn.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByLabelText("Show password"));
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Admin/i }));

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith("/auth/admin/login", {
        email: "admin@qshopn.com",
        password: "secret123",
      });
    });
  });

  it("AdminLoginPage shows error when login fails", async () => {
    api.post.mockRejectedValueOnce({
      response: { data: { message: "Invalid credentials" } },
    });

    render(
      <MemoryRouter>
        <AdminLoginPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText("admin@qshopn.com"), {
      target: { value: "admin@qshopn.com" },
    });
    fireEvent.change(screen.getByPlaceholderText("••••••••"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Sign In to Admin/i }));

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials")).toBeInTheDocument();
    });
  });
});
