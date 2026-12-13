import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import OwnerLayout from "./pages/dashboard/OwnerLayout";

vi.mock("./components/ownerdashboard/DashHeader", () => ({
  default: () => <header data-testid="dash-header">Mock Header</header>,
}));

describe("OwnerLayout", () => {
  it("renders DashboardHeader once around nested route Outlet", () => {
    render(
      <MemoryRouter initialEntries={["/owner/home"]}>
        <Routes>
          <Route element={<OwnerLayout />}>
            <Route path="/owner/home" element={<div>Home Tab Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByTestId("dash-header")).toBeInTheDocument();
    expect(screen.getByText("Home Tab Content")).toBeInTheDocument();
  });
});
