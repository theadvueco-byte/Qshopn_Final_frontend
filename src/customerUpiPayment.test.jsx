import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import api from "@/lib/axios";
import UPIPaymentPage from "@/pages/publicpage/UPIPaymentPage";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { withCredentials: true },
    interceptors: { request: { handlers: [] }, response: { handlers: [] } },
  },
}));

// canvas is not available in the test browser; keep the QR value visible instead.
vi.mock("qrcode.react", () => ({
  QRCodeCanvas: ({ value }) => <canvas data-testid="qr" data-value={value} />,
}));

// The success animation redirects after 2.5 s; the stand-in lets the test trigger it instantly.
vi.mock("@/pages/publicpage/PaymentSuccessScreen", () => ({
  default: ({ orderId, amount, onDone }) => (
    <div>
      <span>success-screen {orderId} {amount}</span>
      <button onClick={onDone}>finish-success</button>
    </div>
  ),
}));

const shop = { publicCode: "ABC123", shopName: "My Cool Shop", active: true };
const UPI_LINK = "upi://pay?pa=shop@upi&pn=My%20Shop&am=230&tn=Order%20ORD-1";
const cartItems = [{ id: 1, name: "Rice", sellingPrice: 100, quantity: 2 }];
const form = { customerName: "Asha", customerPhone: "9876543210" };
const baseState = { orderId: "ORD-1", form, cartItems, total: 999 };

let payLinkResult;
function setupApi() {
  payLinkResult = () => Promise.resolve({ data: { upiLink: UPI_LINK } });
  api.get.mockImplementation((url) => {
    if (url === "/api/public/ABC123") return Promise.resolve({ data: shop });
    if (url.endsWith("/features")) return Promise.resolve({ data: { features: [] } });
    if (url.endsWith("/offer")) return Promise.resolve({ data: { active: false } });
    if (url.endsWith("/qr")) return Promise.resolve({ data: new Blob(["x"]) });
    if (url.endsWith("/pay-upi")) return payLinkResult();
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

function Probe() {
  const loc = useLocation();
  return (
    <div data-testid="location" data-state={JSON.stringify(loc.state ?? null)}>
      {loc.pathname}
    </div>
  );
}

function renderUpi(state = baseState) {
  sessionStorage.setItem("activeShopCode", "ABC123");
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
      <MemoryRouter
        initialEntries={["/ABC123/checkout", { pathname: "/ABC123/payment/upi", state }]}
        initialIndex={1}
      >
        <Routes>
          <Route path="/:shopCode/payment/upi" element={<><UPIPaymentPage /><Probe /></>} />
          <Route path="*" element={<Probe />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

const location = () => screen.getByTestId("location");
const loaded = () => screen.findByText("Pay To (UPI ID)");
const fileInput = () => document.querySelector('input[type="file"]');
const png = (name = "proof.png", size = 1024) => new File([new Uint8Array(size)], name, { type: "image/png" });
const upload = (file) => fireEvent.change(fileInput(), { target: { files: [file] } });

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  global.URL.createObjectURL = vi.fn(() => "blob:preview");
  global.URL.revokeObjectURL = vi.fn();
  setupApi();
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - no payment session", () => {
  it("shows 'Session Expired' when there is no order in the navigation state", async () => {
    renderUpi(null);
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
    expect(screen.getByText("Payment session is no longer available.")).toBeInTheDocument();
  });

  it("shows 'Session Expired' when the order id is missing", async () => {
    renderUpi({ form, cartItems });
    expect(await screen.findByText("Session Expired")).toBeInTheDocument();
  });

  it("Back to Shop returns to the shop home", async () => {
    renderUpi(null);
    fireEvent.click(await screen.findByText("Back to Shop"));
    expect(location().textContent).toBe("/ABC123");
  });

  it("does not ask for a payment link without an order", async () => {
    renderUpi(null);
    await screen.findByText("Session Expired");
    expect(api.get).not.toHaveBeenCalledWith(expect.stringContaining("pay-upi"));
  });
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - payment details", () => {
  it("shows the heading, steps and a Back to Checkout link", async () => {
    renderUpi();
    await loaded();
    expect(screen.getByRole("heading", { name: "UPI Payment" })).toBeInTheDocument();
    expect(screen.getByText("3. UPI Payment")).toBeInTheDocument();
    expect(screen.getByText("4. Confirmation")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Back to Checkout"));
    expect(location().textContent).toBe("/ABC123/checkout");
  });

  it("requests the payment link for this order", async () => {
    renderUpi();
    await loaded();
    expect(api.get).toHaveBeenCalledWith("/api/public/ABC123/order/ORD-1/pay-upi");
  });

  it("shows order id, payee UPI id and the amount from the payment link", async () => {
    renderUpi();
    await loaded();
    expect(screen.getByText("ORD-1")).toBeInTheDocument();
    expect(screen.getByText("shop@upi")).toBeInTheDocument();
    expect(screen.getByText("Amount Payable").parentElement).toHaveTextContent("₹230");
  });

  it("shows the QR for the payment link", async () => {
    renderUpi();
    await loaded();
    expect(screen.getByTestId("qr")).toHaveAttribute("data-value", UPI_LINK);
  });

  it("shows a placeholder QR and the state's amount until the link arrives", async () => {
    payLinkResult = () => new Promise(() => {});
    renderUpi();
    await screen.findByText("Amount Payable");
    expect(screen.getByTestId("qr")).toHaveAttribute("data-value", "upi://pay");
    expect(screen.getByText("Amount Payable").parentElement).toHaveTextContent("₹999");
    expect(screen.queryByText("Pay To (UPI ID)")).toBeNull();
  });

  it("shows an error when the payment link cannot be loaded", async () => {
    payLinkResult = () => Promise.reject(new Error("500"));
    renderUpi();
    expect(await screen.findByText("Failed to load UPI QR")).toBeInTheDocument();
  });

  it("hides the payee row when the link has no UPI id", async () => {
    payLinkResult = () => Promise.resolve({ data: { upiLink: "upi://pay" } });
    renderUpi();
    await waitFor(() => expect(api.get).toHaveBeenCalledWith(expect.stringContaining("pay-upi")));
    expect(screen.queryByText("Pay To (UPI ID)")).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - QR countdown", () => {
  // Only the interval is faked so the rest of the page keeps working normally.
  beforeEach(() => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }));
  afterEach(() => vi.useRealTimers());

  it("starts at 5:00 once the link is loaded and counts down every second", async () => {
    renderUpi();
    await loaded();
    expect(screen.getByText("5:00")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText("4:59")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(61000));
    expect(screen.getByText("3:58")).toBeInTheDocument();
  });

  it("does not count down while the link has not loaded", async () => {
    payLinkResult = () => new Promise(() => {});
    renderUpi();
    await screen.findByText("Amount Payable");
    act(() => vi.advanceTimersByTime(10000));
    expect(screen.getByText("5:00")).toBeInTheDocument();
  });

  it("turns red in the last minute", async () => {
    renderUpi();
    await loaded();
    const label = screen.getByText("5:00").closest("span");
    expect(label.className).not.toContain("rose");
    act(() => vi.advanceTimersByTime(240000));
    expect(screen.getByText("1:00").closest("span").className).toContain("rose");
  });

  it("expires after 5 minutes: QR blurred, upload and confirm disabled, Regenerate shown", async () => {
    renderUpi();
    await loaded();
    act(() => vi.advanceTimersByTime(300000));
    expect(screen.getByText("QR Expired")).toBeInTheDocument();
    expect(screen.getByText("Regenerate QR")).toBeInTheDocument();
    expect(fileInput()).toBeDisabled();
    expect(screen.getByRole("button", { name: /Confirm Payment/ })).toBeDisabled();
  });

  it("Regenerate QR restarts the countdown", async () => {
    renderUpi();
    await loaded();
    act(() => vi.advanceTimersByTime(300000));
    fireEvent.click(screen.getByText("Regenerate QR"));
    expect(screen.getByText("5:00")).toBeInTheDocument();
    expect(screen.queryByText("QR Expired")).toBeNull();
    expect(fileInput()).toBeEnabled();
  });

  // FIXED (was a known issue): "Regenerate QR" only resets the timer; it never asks the server for a new payment link.
  it("asks the server for a fresh payment link when the QR is regenerated", async () => {
    renderUpi();
    await loaded();
    act(() => vi.advanceTimersByTime(300000));
    api.get.mockClear();
    fireEvent.click(screen.getByText("Regenerate QR"));
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining("pay-upi"));
  });
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - uploading the payment proof", () => {
  it("starts with the confirm button disabled and the upload hint shown", async () => {
    renderUpi();
    await loaded();
    expect(screen.getByText("Click to upload payment screenshot")).toBeInTheDocument();
    expect(screen.getByText("JPG or PNG (max 5MB)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirm Payment/ })).toBeDisabled();
    expect(fileInput()).toHaveAttribute("accept", "image/*");
  });

  it("accepts an image, shows a preview and enables confirm", async () => {
    renderUpi();
    await loaded();
    upload(png());
    expect(await screen.findByAltText("Screenshot preview")).toHaveAttribute("src", "blob:preview");
    expect(screen.getByText("Screenshot uploaded")).toBeInTheDocument();
    expect(screen.getByText("Click to replace image")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirm Payment/ })).toBeEnabled();
  });

  it("moves the progress bar when a proof is uploaded", async () => {
    const { container } = renderUpi();
    await loaded();
    const bar = () => container.querySelector('div[style*="width"]');
    expect(bar().style.width).toBe("0%");
    upload(png());
    await screen.findByAltText("Screenshot preview");
    expect(bar().style.width).toBe("33.33%");
  });

  it("rejects a file that is not an image", async () => {
    renderUpi();
    await loaded();
    upload(new File(["x"], "proof.pdf", { type: "application/pdf" }));
    expect(await screen.findByText("Please upload a valid image file")).toBeInTheDocument();
    expect(screen.queryByAltText("Screenshot preview")).toBeNull();
    expect(screen.getByRole("button", { name: /Confirm Payment/ })).toBeDisabled();
  });

  it("clears the error after a valid image is chosen", async () => {
    renderUpi();
    await loaded();
    upload(new File(["x"], "proof.pdf", { type: "application/pdf" }));
    await screen.findByText("Please upload a valid image file");
    upload(png());
    await screen.findByAltText("Screenshot preview");
    expect(screen.queryByText("Please upload a valid image file")).toBeNull();
  });

  it("frees the preview image when it is replaced or the page closes", async () => {
    const { unmount } = renderUpi();
    await loaded();
    upload(png());
    await screen.findByAltText("Screenshot preview");
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });

  // FIXED (was a known issue): the page promises "max 5MB" but never checks the file size.
  it("rejects an image bigger than 5 MB", async () => {
    renderUpi();
    await loaded();
    upload(png("big.png", 6 * 1024 * 1024));
    expect(await screen.findByText(/5\s?MB/i, { selector: "p.text-rose-600, p.text-xs.font-medium" }, { timeout: 300 })).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - confirming payment", () => {
  const confirm = () => fireEvent.click(screen.getByRole("button", { name: /Confirm Payment|Confirming Payment/ }));

  it("sends the screenshot as a file upload for this order", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    renderUpi();
    await loaded();
    const file = png();
    upload(file);
    await screen.findByAltText("Screenshot preview");
    confirm();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, body, config] = api.post.mock.calls[0];
    expect(url).toBe("/api/public/ABC123/order/ORD-1/confirm-payment");
    expect(body).toBeInstanceOf(FormData);
    expect(body.get("screenshot")).toBe(file);
    expect(config.headers["Content-Type"]).toBe("multipart/form-data");
  });

  it("remembers the order and shows the success screen, then opens the confirmation page", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    renderUpi();
    await loaded();
    upload(png());
    await screen.findByAltText("Screenshot preview");
    confirm();
    expect(await screen.findByText(/success-screen ORD-1 230/)).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem("lastOrder"))).toMatchObject({ orderId: "ORD-1", total: 230, paymentMode: "UPI" });
    fireEvent.click(screen.getByText("finish-success"));
    expect(location().textContent).toBe("/ABC123/confirmed");
    expect(JSON.parse(location().dataset.state)).toMatchObject({ orderId: "ORD-1", total: 230, paymentMode: "UPI" });
  });

  it("shows 'Confirming Payment...' and disables the button while sending", async () => {
    let resolve;
    api.post.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    renderUpi();
    await loaded();
    upload(png());
    await screen.findByAltText("Screenshot preview");
    confirm();
    const btn = await screen.findByRole("button", { name: /Confirming Payment/ });
    expect(btn).toBeDisabled();
    resolve({ data: {} });
    await screen.findByText(/success-screen/);
  });

  it("shows an error and lets the customer retry when confirmation fails", async () => {
    api.post.mockRejectedValueOnce(new Error("500"));
    renderUpi();
    await loaded();
    upload(png());
    await screen.findByAltText("Screenshot preview");
    confirm();
    expect(await screen.findByText("Payment confirmation failed. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Confirm Payment/ })).toBeEnabled();
    expect(sessionStorage.getItem("lastOrder")).toBeNull();
    expect(screen.queryByText(/success-screen/)).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("UPIPaymentPage - Pay Now on phones", () => {
  const setUA = (ua) => Object.defineProperty(navigator, "userAgent", { value: ua, configurable: true });
  const originalUA = navigator.userAgent;
  afterEach(() => setUA(originalUA));

  it("is not offered on a desktop browser", async () => {
    renderUpi();
    await loaded();
    expect(screen.queryByText("Pay Now via UPI App")).toBeNull();
  });

  it("is offered on a phone and enabled once the link has loaded", async () => {
    setUA("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)");
    renderUpi();
    await loaded();
    expect(screen.getByRole("button", { name: /Pay Now via UPI App/ })).toBeEnabled();
  });

  it("is disabled while the link has not loaded", async () => {
    setUA("Mozilla/5.0 (Linux; Android 14)");
    payLinkResult = () => new Promise(() => {});
    renderUpi();
    await screen.findByText("Amount Payable");
    expect(screen.getByRole("button", { name: /Pay Now via UPI App/ })).toBeDisabled();
  });
});

/* ------------------------------------------------------------------ */
describe("PaymentSuccessScreen", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const loadReal = async () => (await vi.importActual("@/pages/publicpage/PaymentSuccessScreen")).default;

  it("shows the order id and the amount", async () => {
    const Real = await loadReal();
    render(<Real orderId="ORD-1" amount={1230} onDone={() => {}} />);
    expect(screen.getByText("Payment Successful")).toBeInTheDocument();
    expect(screen.getByText("Order ID: ORD-1")).toBeInTheDocument();
    expect(screen.getByText(/paid successfully/)).toHaveTextContent("1,230 paid successfully");
  });

  // FIXED (was a known issue): the amount is shown without a currency symbol.
  it("shows the amount with the rupee symbol", async () => {
    const Real = await loadReal();
    render(<Real orderId="ORD-1" amount={230} onDone={() => {}} />);
    expect(screen.getByText(/paid successfully/)).toHaveTextContent("₹230");
  });

  it("calls onDone after 2.5 seconds", async () => {
    const Real = await loadReal();
    const onDone = vi.fn();
    render(<Real orderId="O" amount={1} onDone={onDone} />);
    await act(async () => {
      vi.advanceTimersByTime(2400);
    });
    expect(onDone).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(200);
    });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("works without an onDone handler", async () => {
    const Real = await loadReal();
    render(<Real orderId="O" amount={1} />);
    await act(async () => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText("Payment Successful")).toBeInTheDocument();
  });
});
