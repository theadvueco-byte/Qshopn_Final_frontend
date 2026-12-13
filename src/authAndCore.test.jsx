import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import "@/i18n";
import i18n from "@/i18n";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import { cn, getProductOfferDetails } from "@/lib/utils";
import { getShopBasePath } from "@/components/publicshop/shopPath";
import OrderStatusBadge from "@/components/ownerOrder/StatusBadge";
import ShopStatusBadge from "@/components/ownerdashboard/StatusBadge";
import StatsCard from "@/components/ownerdashboard/StatsCard";
import Header from "@/components/Header";
import LoginForm from "@/pages/login/LoginForm";
import ForgotPasswordModal from "@/pages/login/ForgotPasswordModal";
import RegisterForm from "@/pages/register/RegisterForm";
import OtpVerification from "@/pages/register/OtpVerification";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.loading = vi.fn();
  return { default: toast, toast };
});

function LocationProbe() {
  const loc = useLocation();
  return <div data-testid="location">{loc.pathname}</div>;
}

function renderWithRoutes(ui, initial = "/") {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <Routes>
        <Route path="*" element={<>{ui}<LocationProbe /></>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
});

/* ------------------------------------------------------------------ */
/* TC-QS utils                                                         */
/* ------------------------------------------------------------------ */
describe("lib/utils - getProductOfferDetails", () => {
  it("uses explicit offerPercent when configured", () => {
    const r = getProductOfferDetails({ sellingPrice: 90, mrpPrice: 100, offerPercent: 10 });
    expect(r).toMatchObject({ offerPercent: 10, hasDiscount: true, displayMrp: 100, savings: 10 });
  });

  it("derives offerPercent from MRP and selling price when offerPercent is missing", () => {
    const r = getProductOfferDetails({ sellingPrice: 80, mrpPrice: 100 });
    expect(r.offerPercent).toBe(20);
    expect(r.savings).toBe(20);
  });

  it("falls back to a default 10% offer when no MRP is given", () => {
    const r = getProductOfferDetails({ sellingPrice: 90 });
    expect(r.offerPercent).toBe(10);
    expect(r.displayMrp).toBe(100);
    expect(r.savings).toBe(10);
  });

  it("returns zeros for a missing product or zero price", () => {
    expect(getProductOfferDetails(null)).toMatchObject({ offerPercent: 0, hasDiscount: false, displayMrp: 0, savings: 0 });
    expect(getProductOfferDetails({ sellingPrice: 0 }).hasDiscount).toBe(false);
  });

  it("ignores offerPercent of 0 and treats string numbers as numbers", () => {
    const r = getProductOfferDetails({ sellingPrice: "75", mrpPrice: "100", offerPercent: 0 });
    expect(r.offerPercent).toBe(25);
    expect(r.sellingPrice).toBe(75);
  });
});

describe("lib/utils - cn", () => {
  it("merges conflicting tailwind classes and drops falsy values", () => {
    expect(cn("px-2", "px-4", false, null, "font-bold")).toBe("px-4 font-bold");
  });
});

describe("shopPath - getShopBasePath", () => {
  it("returns empty string when shop is missing", () => {
    expect(getShopBasePath(null)).toBe("");
  });

  it("includes a slugified shop name for FREE_TRIAL shops", () => {
    expect(
      getShopBasePath({ shopPlanStatus: "FREE_TRIAL", publicCode: "ABC123", shopName: "My Cool Shop" })
    ).toBe("/ABC123/My-Cool-Shop");
  });

  it("uses only the public code for paid shops", () => {
    expect(getShopBasePath({ shopPlanStatus: "ACTIVE", publicCode: "ABC123", shopName: "x" })).toBe("/ABC123");
  });
});

/* ------------------------------------------------------------------ */
/* Small presentational components                                     */
/* ------------------------------------------------------------------ */
describe("Status badges and stats card", () => {
  it("order StatusBadge replaces underscores and colours by status", () => {
    render(<OrderStatusBadge status="OUT_FOR_DELIVERY" />);
    const badge = screen.getByText("OUT FOR DELIVERY");
    expect(badge.className).toContain("bg-purple-100");
  });

  it.each([
    ["NEW", "bg-indigo-100"],
    ["PAID", "bg-teal-100"],
    ["PENDING_PAYMENT", "bg-yellow-100"],
    ["CONFIRMED", "bg-blue-100"],
    ["COMPLETED", "bg-green-100"],
    ["CANCELLED", "bg-red-100"],
    ["SOMETHING_ELSE", "bg-gray-100"],
  ])("order StatusBadge %s uses %s", (status, cls) => {
    render(<OrderStatusBadge status={status} />);
    expect(screen.getByText(status.replaceAll("_", " ")).className).toContain(cls);
  });

  it("shop StatusBadge shows Shop Active / Inactive", () => {
    const { rerender } = render(<ShopStatusBadge active />);
    expect(screen.getByText("Shop Active").className).toContain("bg-green-100");
    rerender(<ShopStatusBadge active={false} />);
    expect(screen.getByText("Inactive").className).toContain("bg-red-100");
  });

  it("StatsCard renders title and value", () => {
    render(<StatsCard title="Total Orders" value={42} />);
    expect(screen.getByText("Total Orders")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
/* Landing header                                                      */
/* ------------------------------------------------------------------ */
describe("Header (landing page)", () => {
  afterEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("shows navigation anchors and auth links", () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );
    expect(screen.getByRole("link", { name: "How It Works" })).toHaveAttribute("href", "#how-it-works");
    expect(screen.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "#pricing");
    expect(screen.getByRole("link", { name: "Why Qshopn" })).toHaveAttribute("href", "#why-qshopn");
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "#contact");
    expect(screen.getAllByRole("link", { name: "Sign In" })[0]).toHaveAttribute("href", "/login");
    expect(screen.getAllByRole("link", { name: /Sign Up Free/ })[0]).toHaveAttribute("href", "/register");
  });

  it("switches language to Tamil and back, persisting the choice", async () => {
    render(
      <MemoryRouter>
        <Header />
      </MemoryRouter>
    );
    const tamil = screen.getAllByRole("button").find((b) => /[஀-௿]/.test(b.textContent));
    fireEvent.click(tamil);
    expect(localStorage.getItem("lang")).toBe("ta");
    await waitFor(() => expect(i18n.language).toBe("ta"));

    fireEvent.click(screen.getAllByRole("button", { name: "EN" })[0]);
    expect(localStorage.getItem("lang")).toBe("en");
    await waitFor(() => expect(i18n.language).toBe("en"));
  });
});

/* ------------------------------------------------------------------ */
/* Login                                                               */
/* ------------------------------------------------------------------ */
describe("LoginForm", () => {
  const fill = (container, email, password) => {
    fireEvent.change(container.querySelector('input[type="email"]'), { target: { value: email } });
    fireEvent.change(container.querySelector('input[type="password"]'), { target: { value: password } });
  };

  it("renders email, password, forgot password link and sign-up link", () => {
    const { container } = renderWithRoutes(<LoginForm />);
    expect(container.querySelector('input[type="email"]')).toBeRequired();
    expect(container.querySelector('input[type="password"]')).toBeRequired();
    expect(screen.getByRole("button", { name: "Login" })).toBeInTheDocument();
    expect(screen.getByText("Forgot password?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign Up" })).toHaveAttribute("href", "/register");
  });

  it("toggles password visibility", () => {
    const { container } = renderWithRoutes(<LoginForm />);
    const toggle = container.querySelector('button[type="button"]');
    fireEvent.click(toggle);
    expect(container.querySelector('input[type="password"]')).toBeNull();
    fireEvent.click(toggle);
    expect(container.querySelector('input[type="password"]')).not.toBeNull();
  });

  it("logs a CLIENT in with a trimmed, lower-cased email and goes to the owner home", async () => {
    api.post.mockResolvedValueOnce({ data: { role: "CLIENT", fullName: "Asha", onboarding: true } });
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "  Asha@Example.COM ", "Secret123");
    fireEvent.submit(container.querySelector("form"));

    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/owner/home"));
    expect(api.post).toHaveBeenCalledWith("/auth/login", { email: "asha@example.com", password: "Secret123" }, { timeout: 20000 });
    expect(localStorage.getItem("role")).toBe("CLIENT");
    expect(localStorage.getItem("email")).toBe("asha@example.com");
    expect(localStorage.getItem("fullName")).toBe("Asha");
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("sends a CLIENT who has not finished onboarding to /onboarding/info", async () => {
    api.post.mockResolvedValueOnce({ data: { role: "CLIENT", onboarding: false } });
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "new@shop.com", "Secret123");
    fireEvent.submit(container.querySelector("form"));
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/onboarding/info"));
  });

  it("routes the admin account through /auth/admin/login and on to /admin", async () => {
    api.post.mockResolvedValueOnce({ data: { role: "ADMIN", fullName: "Admin" } });
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "dharanpostmail@gmail.com", "AdminPass1");
    fireEvent.submit(container.querySelector("form"));
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/admin"));
    expect(api.post.mock.calls[0][0]).toBe("/auth/admin/login");
  });

  it("shows the server message when login fails and stays on the page", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "Invalid credentials" } } });
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "a@b.com", "wrong");
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(screen.getByTestId("location")).toHaveTextContent("/");
    expect(localStorage.getItem("role")).toBeNull();
  });

  it("falls back to a generic message when the server gives none", async () => {
    api.post.mockRejectedValueOnce(new Error("network"));
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "a@b.com", "wrong");
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Login failed. Try again later.")).toBeInTheDocument();
  });

  it("disables the button and shows a loading label while the request is pending", async () => {
    let resolve;
    api.post.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const { container } = renderWithRoutes(<LoginForm />);
    fill(container, "a@b.com", "Secret123");
    fireEvent.submit(container.querySelector("form"));
    const btn = await screen.findByRole("button", { name: /Please wait/ });
    expect(btn).toBeDisabled();
    resolve({ data: { role: "CLIENT", onboarding: true } });
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/owner/home"));
  });

  it("opens the forgot password dialog", async () => {
    renderWithRoutes(<LoginForm />);
    fireEvent.click(screen.getByText("Forgot password?"));
    expect(await screen.findByText("Forgot Password")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
/* Forgot password                                                     */
/* ------------------------------------------------------------------ */
describe("ForgotPasswordModal", () => {
  it("disables Send OTP until an email is typed", () => {
    render(<ForgotPasswordModal open onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Send OTP" })).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "a@b.com" } });
    expect(screen.getByRole("button", { name: "Send OTP" })).toBeEnabled();
  });

  it("walks through request OTP -> verify OTP -> reset password", async () => {
    api.post.mockResolvedValue({ data: {} });
    const onClose = vi.fn();
    render(<ForgotPasswordModal open onClose={onClose} />);

    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByPlaceholderText("Enter OTP")).toBeInTheDocument();
    expect(api.post.mock.calls[0][0]).toBe("/api/auth/password-reset/request");
    expect(api.post.mock.calls[0][2].params).toEqual({ email: "a@b.com" });

    fireEvent.change(screen.getByPlaceholderText("Enter OTP"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    const pw = await screen.findByPlaceholderText("New password");
    expect(api.post).toHaveBeenCalledWith("/api/auth/password-reset/verify-otp", { email: "a@b.com", otp: "123456" }, { timeout: 30000 });

    fireEvent.change(pw, { target: { value: "NewPass123" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledWith(false));
    expect(api.post).toHaveBeenCalledWith("/api/auth/password-reset/reset", { email: "a@b.com", newPassword: "NewPass123" }, { timeout: 30000 });
  });

  it("shows the server error when the OTP request fails and stays on step 1", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "Email not registered" } } });
    render(<ForgotPasswordModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "x@y.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByText("Email not registered")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Enter OTP")).toBeNull();
  });

  it("shows 'Invalid OTP' fallback when verification fails without a message", async () => {
    api.post.mockResolvedValueOnce({ data: {} }).mockRejectedValueOnce(new Error("x"));
    render(<ForgotPasswordModal open onClose={vi.fn()} />);
    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
    fireEvent.change(await screen.findByPlaceholderText("Enter OTP"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify OTP" }));
    expect(await screen.findByText("Invalid OTP")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
/* Register                                                            */
/* ------------------------------------------------------------------ */
describe("RegisterForm", () => {
  const getInputs = (container) => {
    const i = container.querySelectorAll("input");
    return { name: i[0], email: i[1], phone: i[2], pw: i[3], confirm: i[4], captcha: i[5], terms: i[6] };
  };
  const captchaText = (container) => container.querySelector(".font-mono").textContent;

  const fillValid = (container, captcha) => {
    const f = getInputs(container);
    fireEvent.change(f.name, { target: { value: "Asha K" } });
    fireEvent.change(f.email, { target: { value: "asha@example.com" } });
    fireEvent.change(f.phone, { target: { value: "+91 98765 43210" } });
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    fireEvent.change(f.captcha, { target: { value: captcha } });
  };

  it("renders all fields, a 5-character captcha and a required terms checkbox", () => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    const f = getInputs(container);
    expect(f.terms).toBeRequired();
    expect(captchaText(container)).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
    expect(screen.getByRole("button", { name: "Register & Send OTP" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
  });

  it("refresh button generates a new captcha", () => {
    const spy = vi.spyOn(Math, "random").mockReturnValue(0);
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    expect(captchaText(container)).toBe("AAAAA");
    spy.mockReturnValue(0.99);
    fireEvent.click(container.querySelector('button[aria-label="Get a new code"]'));
    expect(captchaText(container)).toBe("99999");
    spy.mockRestore();
  });

  it.each([
    ["short", "Password must be at least 8 characters"],
    ["alllowercase1", "Password must contain at least one uppercase letter"],
    ["NoNumbersHere", "Password must contain at least one number"],
  ])("shows a live password validation message for %s", async (pw, msg) => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fireEvent.change(getInputs(container).pw, { target: { value: pw } });
    expect(await screen.findByText(msg)).toBeInTheDocument();
  });

  it("shows 'Passwords do not match' when confirmation differs", async () => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    const f = getInputs(container);
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret124" } });
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
  });

  it("rejects a wrong captcha without calling the API, and clears the captcha input", () => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fillValid(container, "ZZZZZ");
    fireEvent.submit(container.querySelector("form"));
    expect(api.post).not.toHaveBeenCalled();
    expect(getInputs(container).captcha.value).toBe("");
    expect(container.querySelector("p.text-red-600")).not.toBeNull();
  });

  it("accepts the captcha case-insensitively, registers and moves to the OTP step", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    const code = captchaText(container);
    fillValid(container, code.toLowerCase());
    fireEvent.submit(container.querySelector("form"));

    expect(await screen.findByText("Verify OTP")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith(
      "/auth/register",
      expect.objectContaining({
        fullName: "Asha K",
        email: "asha@example.com",
        password: "Secret123",
        confirmPassword: "Secret123",
      }),
      { timeout: 30000 }
    );
    expect(localStorage.getItem("registerEmail")).toBe("asha@example.com");
  });

  // FIXED: the form now has a mobile number field (country code + number) and sends it.
  it("has a mobile number field on the registration form", () => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    expect(container.querySelector('input[type="tel"]')).not.toBeNull();
    expect(screen.getByText("Mobile Number")).toBeInTheDocument();
  });

  it("sends the mobile number the owner typed (digits with the country code)", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fillValid(container, captchaText(container));
    fireEvent.submit(container.querySelector("form"));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].phone).toBe("919876543210");
  });

  it("stops and asks for a valid mobile number when it is empty or too short", () => {
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    const f = getInputs(container);
    fireEvent.change(f.name, { target: { value: "Asha K" } });
    fireEvent.change(f.email, { target: { value: "asha@example.com" } });
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    fireEvent.change(f.captcha, { target: { value: captchaText(container) } });
    fireEvent.submit(container.querySelector("form"));
    expect(screen.getByText("Please enter a valid mobile number")).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });
  it("shows the server's 'Phone number is required' message under the captcha", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "Phone number is required" } } });
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fillValid(container, captchaText(container));
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Phone number is required")).toBeInTheDocument();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("shows the server error when registration fails and stays on the form", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "Email already registered" } } });
    const { container } = render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
    fillValid(container, captchaText(container));
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Email already registered")).toBeInTheDocument();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* OTP verification                                                    */
/* ------------------------------------------------------------------ */
describe("OtpVerification", () => {
  const otpInputs = (container) => Array.from(container.querySelectorAll('input[inputmode="numeric"]'));

  it("renders six single-digit inputs and focuses the first", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    const inputs = otpInputs(container);
    expect(inputs).toHaveLength(6);
    inputs.forEach((i) => expect(i).toHaveAttribute("maxlength", "1"));
    expect(document.activeElement).toBe(inputs[0]);
  });

  it("accepts digits only and moves focus to the next box", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    const inputs = otpInputs(container);
    fireEvent.change(inputs[0], { target: { value: "a" } });
    expect(inputs[0].value).toBe("");
    fireEvent.change(inputs[0], { target: { value: "7" } });
    expect(inputs[0].value).toBe("7");
    expect(document.activeElement).toBe(inputs[1]);
  });

  it("Backspace on an empty box moves focus back", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    const inputs = otpInputs(container);
    inputs[2].focus();
    fireEvent.keyDown(inputs[2], { key: "Backspace" });
    expect(document.activeElement).toBe(inputs[1]);
  });

  it("pastes a 6-digit code across all boxes", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    const inputs = otpInputs(container);
    fireEvent.paste(inputs[0], { clipboardData: { getData: () => "123456" } });
    expect(inputs.map((i) => i.value).join("")).toBe("123456");
  });

  it("ignores a paste that is not exactly 6 digits", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    const inputs = otpInputs(container);
    fireEvent.paste(inputs[0], { clipboardData: { getData: () => "123" } });
    expect(inputs.map((i) => i.value).join("")).toBe("");
  });

  it("does not call the API for an incomplete OTP", async () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    fireEvent.change(otpInputs(container)[0], { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Create Account" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Verify & Create Account" })).toBeEnabled());
    expect(api.post).not.toHaveBeenCalled();
  });

  it("verifies a full OTP for the registered email and redirects to /login", async () => {
    localStorage.setItem("registerEmail", "asha@example.com");
    api.post.mockResolvedValueOnce({ data: {} });
    const { container } = renderWithRoutes(<OtpVerification />);
    fireEvent.paste(otpInputs(container)[0], { clipboardData: { getData: () => "654321" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Create Account" }));
    await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent("/login"));
    expect(api.post).toHaveBeenCalledWith("/auth/verify-email-otp", { email: "asha@example.com", otp: "654321" });
  });

  it("shows the server error for an invalid OTP and stays on the page", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "OTP expired" } } });
    const { container } = renderWithRoutes(<OtpVerification />, "/register");
    fireEvent.paste(otpInputs(container)[0], { clipboardData: { getData: () => "111111" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Create Account" }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(screen.getByTestId("location")).toHaveTextContent("/register");
  });
});

/* ------------------------------------------------------------------ */
/* Bug report of 12 Dec 2026 - registration, OTP, login, forgot password */
/* ------------------------------------------------------------------ */
describe("Bug report fixes", () => {
  const renderRegister = () =>
    render(
      <MemoryRouter>
        <RegisterForm />
      </MemoryRouter>
    );
  const fields = (container) => {
    const i = container.querySelectorAll("input");
    return { name: i[0], email: i[1], phone: i[2], pw: i[3], confirm: i[4], captcha: i[5] };
  };
  const captchaCode = (container) => container.querySelector(".font-mono").textContent;
  const fillAllExceptPassword = (f) => {
    fireEvent.change(f.name, { target: { value: "Asha K" } });
    fireEvent.change(f.email, { target: { value: "asha@example.com" } });
    fireEvent.change(f.phone, { target: { value: "+91 98765 43210" } });
  };

  it("Bug 2: an invalid password keeps the owner on the form and sends nothing", async () => {
    const { container } = renderRegister();
    const f = fields(container);
    fillAllExceptPassword(f);
    fireEvent.change(f.pw, { target: { value: "secret123" } });
    fireEvent.change(f.confirm, { target: { value: "secret123" } });
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Password must contain at least one uppercase letter")).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("Bug 2: a password that does not match its confirmation also blocks the form", () => {
    const { container } = renderRegister();
    const f = fields(container);
    fillAllExceptPassword(f);
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret124" } });
    fireEvent.submit(container.querySelector("form"));
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.queryByText("Verify OTP")).toBeNull();
  });

  it("Bug 3: the captcha box is locked until the password is valid and confirmed", () => {
    const { container } = renderRegister();
    const f = fields(container);
    expect(f.captcha).toBeDisabled();
    fireEvent.change(f.pw, { target: { value: "secret123" } });
    fireEvent.change(f.confirm, { target: { value: "secret123" } });
    expect(f.captcha).toBeDisabled();
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    expect(f.captcha).toBeDisabled();
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    expect(f.captcha).toBeEnabled();
    fireEvent.change(f.pw, { target: { value: "weak" } });
    expect(f.captcha).toBeDisabled();
  });

  it("Bug 3: the password message sits under the Password field and the mismatch under Confirm Password", async () => {
    const { container } = renderRegister();
    const f = fields(container);
    fireEvent.change(f.pw, { target: { value: "secret123" } });
    fireEvent.change(f.confirm, { target: { value: "different1" } });
    const pwMsg = await screen.findByText("Password must contain at least one uppercase letter");
    const confirmMsg = await screen.findByText("Passwords do not match");
    expect(f.pw.closest("div.mb-4")).toContainElement(pwMsg);
    expect(f.confirm.closest("div.mb-4")).toContainElement(confirmMsg);
    expect(f.pw.closest("div.mb-4")).not.toContainElement(confirmMsg);
    expect(f.confirm.closest("div.mb-4")).not.toContainElement(pwMsg);
  });

  it("Bug 3: an empty form shows a message under every field", () => {
    const { container } = renderRegister();
    fireEvent.submit(container.querySelector("form"));
    const f = fields(container);
    expect(f.name.closest("div.mb-4")).toHaveTextContent("Full name is required");
    expect(f.email.closest("div.mb-4")).toHaveTextContent("Email is required");
    expect(f.phone.closest("div.mb-4")).toHaveTextContent("Please enter a valid mobile number");
    expect(f.pw.closest("div.mb-4")).toHaveTextContent("Password is required");
    expect(f.confirm.closest("div.mb-4")).toHaveTextContent("Please confirm your password");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("Bug 3: a wrong email format is reported under the Email field", () => {
    const { container } = renderRegister();
    const f = fields(container);
    fireEvent.change(f.email, { target: { value: "not-an-email" } });
    fireEvent.submit(container.querySelector("form"));
    expect(f.email.closest("div.mb-4")).toHaveTextContent("Please enter a valid email address");
  });

  it("a field message goes away when the owner types in that field", () => {
    const { container } = renderRegister();
    fireEvent.submit(container.querySelector("form"));
    const f = fields(container);
    expect(f.name.closest("div.mb-4")).toHaveTextContent("Full name is required");
    fireEvent.change(f.name, { target: { value: "A" } });
    expect(f.name.closest("div.mb-4")).not.toHaveTextContent("Full name is required");
  });

  it("shows the wrong-captcha message as readable text (not a key)", () => {
    const { container } = renderRegister();
    const f = fields(container);
    fillAllExceptPassword(f);
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    fireEvent.change(f.captcha, { target: { value: "ZZZZZ" } });
    fireEvent.submit(container.querySelector("form"));
    expect(screen.getByText("Verification code does not match")).toBeInTheDocument();
  });

  it("shows a clear message when the server is too slow (timeout)", async () => {
    api.post.mockRejectedValueOnce({ code: "ECONNABORTED" });
    const { container } = renderRegister();
    const f = fields(container);
    fillAllExceptPassword(f);
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    fireEvent.change(f.captcha, { target: { value: captchaCode(container) } });
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("The server is taking too long. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Register & Send OTP" })).toBeEnabled();
  });

  it("Password field only: a show/hide eye toggles the password and the confirm field has none", () => {
    const { container } = renderRegister();
    const f = fields(container);
    expect(f.pw).toHaveAttribute("type", "password");
    expect(screen.getAllByRole("button", { name: /show password|hide password/i })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(f.pw).toHaveAttribute("type", "text");
    expect(f.confirm).toHaveAttribute("type", "password");
    expect(f.pw.closest("div.mb-4")).toContainElement(screen.getByRole("button", { name: "Hide password" }));
    expect(f.confirm.closest("div.mb-4").querySelector("button")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(f.pw).toHaveAttribute("type", "password");
  });

  it("Bug 1: the mobile number is sent with the country code", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const { container } = renderRegister();
    const f = fields(container);
    fillAllExceptPassword(f);
    fireEvent.change(f.pw, { target: { value: "Secret123" } });
    fireEvent.change(f.confirm, { target: { value: "Secret123" } });
    fireEvent.change(f.captcha, { target: { value: captchaCode(container) } });
    fireEvent.submit(container.querySelector("form"));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].phone).toBe("919876543210");
  });

  it("Bug 4: the OTP page says where the code was sent (the registered email)", () => {
    localStorage.setItem("registerEmail", "asha@example.com");
    renderWithRoutes(<OtpVerification />);
    expect(screen.getByText("Enter the 6-digit OTP sent to asha@example.com")).toBeInTheDocument();
    expect(screen.queryByText(/phone/i)).toBeNull();
  });

  it("Bug 4: an incomplete OTP shows readable text and no 'verifying' message is left hanging", () => {
    const { container } = renderWithRoutes(<OtpVerification />);
    fireEvent.change(container.querySelectorAll("input")[0], { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Create Account" }));
    expect(screen.getByText("Please enter complete OTP")).toBeInTheDocument();
    expect(toast.loading).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("Bug 4: the server's OTP message is shown as it is", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "OTP expired" } } });
    const { container } = renderWithRoutes(<OtpVerification />, "/register");
    fireEvent.paste(container.querySelectorAll("input")[0], { clipboardData: { getData: () => "111111" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Create Account" }));
    expect(await screen.findByText("OTP expired")).toBeInTheDocument();
  });

  it("Resend OTP: the button is locked for 30 seconds, then asks the server to email a new code", async () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem("registerEmail", "asha@example.com");
      api.post.mockResolvedValueOnce({ data: {} });
      renderWithRoutes(<OtpVerification />);
      expect(screen.getByRole("button", { name: "Resend code in 30s" })).toBeDisabled();
      for (let i = 0; i < 30; i++) await act(async () => { vi.advanceTimersByTime(1000); });
      const btn = screen.getByRole("button", { name: "Resend code" });
      expect(btn).toBeEnabled();
      await act(async () => { fireEvent.click(btn); });
      expect(api.post).toHaveBeenCalledWith("/auth/resend-otp", { email: "asha@example.com" }, expect.anything());
      expect(toast.success).toHaveBeenCalledWith("A new code was sent to your email");
      expect(screen.getByRole("button", { name: "Resend code in 30s" })).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("Resend OTP: shows the server's message when a new code cannot be sent", async () => {
    vi.useFakeTimers();
    try {
      localStorage.setItem("registerEmail", "asha@example.com");
      api.post.mockRejectedValueOnce({ response: { data: { message: "Email already verified. Please log in." } } });
      renderWithRoutes(<OtpVerification />);
      for (let i = 0; i < 30; i++) await act(async () => { vi.advanceTimersByTime(1000); });
      await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Resend code" })); });
      expect(screen.getByText("Email already verified. Please log in.")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("Resend OTP: coming from the login page sends a new code at once", async () => {
    localStorage.setItem("registerEmail", "asha@example.com");
    api.post.mockResolvedValueOnce({ data: {} });
    renderWithRoutes(<OtpVerification autoSend />);
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/auth/resend-otp", { email: "asha@example.com" }, expect.anything()));
  });

  it("OTP is required: 'Email not verified' at login offers to verify and opens the OTP step", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "Email not verified" } } });
    const { container } = renderWithRoutes(<LoginForm />);
    const i = container.querySelectorAll("input");
    fireEvent.change(i[0], { target: { value: "Asha@Example.com" } });
    fireEvent.change(i[1], { target: { value: "Secret123" } });
    fireEvent.submit(container.querySelector("form"));
    fireEvent.click(await screen.findByRole("button", { name: "Verify your email now" }));
    expect(localStorage.getItem("registerEmail")).toBe("asha@example.com");
    expect(screen.getByTestId("location")).toHaveTextContent("/register");
  });

  it("Bug 5: login stops waiting and shows a clear message when the server does not answer", async () => {
    api.post.mockRejectedValueOnce({ code: "ECONNABORTED" });
    const { container } = renderWithRoutes(<LoginForm />);
    const i = container.querySelectorAll("input");
    fireEvent.change(i[0], { target: { value: "asha@example.com" } });
    fireEvent.change(i[1], { target: { value: "Secret123" } });
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("Login is taking too long. Please check your connection and try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Login" })).toBeEnabled();
  });

  it("Bug 5: login sends its request with a 20 second limit", async () => {
    api.post.mockResolvedValueOnce({ data: { role: "CLIENT", fullName: "A", onboarding: true } });
    const { container } = renderWithRoutes(<LoginForm />);
    const i = container.querySelectorAll("input");
    fireEvent.change(i[0], { target: { value: "asha@example.com" } });
    fireEvent.change(i[1], { target: { value: "Secret123" } });
    fireEvent.submit(container.querySelector("form"));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][2]).toEqual({ timeout: 20000 });
  });

  it("Bug 6: forgot password sends the email cleaned and encoded (a '+' address and capitals work)", async () => {
    api.post.mockResolvedValueOnce({ data: "OTP sent" });
    renderWithRoutes(<ForgotPasswordModal open onClose={() => {}} />);
    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "  Asha+Shop@Example.com " } });
    fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, body, cfg] = api.post.mock.calls[0];
    expect(url).toBe("/api/auth/password-reset/request");
    expect(body).toBeNull();
    expect(cfg.params).toEqual({ email: "asha+shop@example.com" });
    expect(cfg.timeout).toBe(30000);
    expect(toast.success).toHaveBeenCalledWith("OTP sent to your email. Please check your inbox and spam folder.");
  });

  it("Bug 6: forgot password shows a clear message when the server is too slow", async () => {
    api.post.mockRejectedValueOnce({ code: "ECONNABORTED" });
    renderWithRoutes(<ForgotPasswordModal open onClose={() => {}} />);
    fireEvent.change(screen.getByPlaceholderText("Enter registered email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send OTP" }));
    expect(await screen.findByText("The server is taking too long. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send OTP" })).toBeEnabled();
  });

  it("Bug 6: opening Forgot password clears an old login error such as 'User not found'", async () => {
    api.post.mockRejectedValueOnce({ response: { data: { message: "User not found" } } });
    const { container } = renderWithRoutes(<LoginForm />);
    const i = container.querySelectorAll("input");
    fireEvent.change(i[0], { target: { value: "x@y.com" } });
    fireEvent.change(i[1], { target: { value: "Secret123" } });
    fireEvent.submit(container.querySelector("form"));
    expect(await screen.findByText("User not found")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Forgot password?"));
    expect(screen.queryByText("User not found")).toBeNull();
  });
});