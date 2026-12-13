import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import i18n from "@/i18n";
import api from "@/lib/axios";
import toast from "react-hot-toast";
import OnboardingLayout from "@/components/onboarding/OnboardingLayout";
import CategorySection from "@/pages/onboarding/CategorySelect";
import InfoPage from "@/pages/onboarding/InfoPage";
import AddressPage from "@/pages/onboarding/AddressPage";
import BrandingPage from "@/pages/onboarding/BrandingPage";
import LocationCapture from "@/pages/onboarding/LocationCapture";
import LocationPage from "@/pages/onboarding/LocationPage";
import UpiVerifyPage from "@/pages/onboarding/UpiVerifyPage";
import OnboardingModal from "@/pages/dashboard/OnboardingModal";

vi.mock("@/lib/axios", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
vi.mock("react-hot-toast", () => {
  const toast = vi.fn();
  toast.success = vi.fn();
  toast.error = vi.fn();
  toast.loading = vi.fn(() => "tid");
  return { default: toast, toast };
});
vi.mock("qrcode.react", () => ({ QRCodeCanvas: ({ value }) => <div data-testid="qr" data-value={value} /> }));

const T = (k, o) => i18n.t(k, o);

function Loc() {
  return <div data-testid="loc">{useLocation().pathname}</div>;
}
const renderAt = (ui, path = "/start") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/start" element={ui} />
        <Route path="*" element={<Loc />} />
      </Routes>
    </MemoryRouter>
  );
const here = () => screen.getByTestId("loc").textContent;
const raw = (el) => /^onboarding\.[\w.]+$/.test((el?.textContent ?? el ?? "").trim());

beforeEach(async () => {
  vi.clearAllMocks();
  localStorage.clear();
  await i18n.changeLanguage("en");
  Element.prototype.scrollIntoView = vi.fn();
  URL.createObjectURL = vi.fn(() => "blob:preview");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

/* ================================================================== */
/* MODULE 9 - Owner onboarding steps                                   */
/* ================================================================== */
describe("OnboardingLayout", () => {
  const renderLayout = (step = 2) =>
    render(
      <OnboardingLayout step={step} title="Page title" description="Page desc" imageSrc="/img/x.jpg">
        <div>CHILD</div>
      </OnboardingLayout>
    );

  it("shows title, description, the step content and the preview picture", () => {
    renderLayout();
    expect(screen.getByRole("heading", { name: "Page title" })).toBeInTheDocument();
    expect(screen.getByText("Page desc")).toBeInTheDocument();
    expect(screen.getByText("CHILD")).toBeInTheDocument();
    expect(screen.getByAltText("Onboarding preview")).toHaveAttribute("src", "/img/x.jpg");
  });

  it("lists the five steps and shows 'Step N of 5'", () => {
    renderLayout(3);
    ["Info", "Address", "Branding", "Location", "UPI Verify"].forEach((s) => expect(screen.getByText(s)).toBeInTheDocument());
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
  });

  it("marks the current and finished steps and leaves the next ones grey", () => {
    renderLayout(3);
    const circles = ["1", "2", "3", "4", "5"].map((n) => screen.getByText(n, { selector: "div.rounded-full" }));
    expect(circles.map((c) => c.className.includes("bg-primary"))).toEqual([true, true, true, false, false]);
  });

  it("scrolls the current step into view", () => {
    renderLayout(4);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
  });

  it("switches to Tamil, translates the steps and the step counter, and remembers the choice", async () => {
    renderLayout(2);
    fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
    expect(await screen.findByText("படி 2 / 5")).toBeInTheDocument();
    expect(screen.getByText("முகவரி")).toBeInTheDocument();
    expect(localStorage.getItem("lang")).toBe("ta");
    expect(screen.getByText(/பதிப்புரிமை/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(await screen.findByText("Step 2 of 5")).toBeInTheDocument();
    expect(localStorage.getItem("lang")).toBe("en");
  });

  it("shows the copyright footer in English", () => {
    renderLayout();
    expect(screen.getByText("© Copyright 2025. All Rights Reserved by Qshopn.")).toBeInTheDocument();
  });
});

describe("CategorySection", () => {
  const setup = (value = "") => {
    const onChange = vi.fn();
    render(<CategorySection value={value} onChange={onChange} />);
    return { onChange, box: screen.getByPlaceholderText("Search or select category") };
  };

  it("starts closed, opens on focus and lists the 43 categories", () => {
    const { box } = setup();
    expect(screen.queryByRole("listitem")).toBeNull();
    fireEvent.focus(box);
    expect(screen.getAllByRole("listitem")).toHaveLength(43);
  });

  it("filters while typing, ignoring capitals and spaces", () => {
    const { box } = setup();
    fireEvent.change(box, { target: { value: "KIRANA" } });
    expect(screen.getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Grocery / Kirana"]);
    fireEvent.change(box, { target: { value: "sweet shop" } });
    expect(screen.getAllByRole("listitem").map((l) => l.textContent)).toEqual(["Sweet Shop"]);
    fireEvent.change(box, { target: { value: "sweetshop" } });
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("says 'No category found' when nothing matches", () => {
    const { box } = setup();
    fireEvent.change(box, { target: { value: "zzzz" } });
    expect(screen.getByText("No category found")).toBeInTheDocument();
  });

  it("choosing a category reports it, fills the box and closes the list", () => {
    const { box, onChange } = setup();
    fireEvent.focus(box);
    fireEvent.click(screen.getByText("Bakery"));
    expect(onChange).toHaveBeenCalledWith("Bakery");
    expect(box).toHaveValue("Bakery");
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("closes when the owner clicks outside", () => {
    const { box } = setup();
    fireEvent.focus(box);
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("listitem")).toBeNull();
  });

  it("starts with the saved value in the box and ticks it in the list", () => {
    const { box } = setup("Cafe");
    expect(box).toHaveValue("Cafe");
    fireEvent.focus(box);
    const item = screen.getByText("Cafe").closest("li");
    expect(item.className).toContain("text-primary");
  });

  // FIXED (was a known issue): only a click on the list sets the category. If the owner types the exact name ("Bakery")
  // and moves on without clicking it, nothing is reported, so the page sends an empty category.
  it("accepts a category that was typed exactly", () => {
    const { box, onChange } = setup();
    fireEvent.change(box, { target: { value: "Bakery" } });
    expect(onChange).toHaveBeenCalledWith("Bakery");
  });

  // FIXED (was a known issue): the label, placeholder and 'No category found' are fixed English, not translated.
  it("shows the label in Tamil when Tamil is chosen", async () => {
    await i18n.changeLanguage("ta");
    render(<CategorySection value="" onChange={vi.fn()} />);
    expect(screen.queryByText("Shop Category")).toBeNull();
    expect(screen.getByText("கடை வகை")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("வகையைத் தேடவும் அல்லது தேர்வு செய்யவும்")).toBeInTheDocument();
  });
});

describe("InfoPage (step 1)", () => {
  const fill = () => {
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.info.shopNamePlaceholder")), { target: { value: "Fresh Mart" } });
    fireEvent.focus(screen.getByPlaceholderText("Search or select category"));
    fireEvent.click(screen.getByText("Bakery"));
    fireEvent.change(screen.getByPlaceholderText("98xxx xx097"), { target: { value: "9876543210" } });
  };
  const go = () => fireEvent.click(screen.getByRole("button", { name: T("onboarding.info.continue") }));

  it("shows the title, description, three fields with help texts and Step 1", () => {
    renderAt(<InfoPage />);
    expect(screen.getByRole("heading", { name: T("onboarding.info.title") })).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.info.description"))).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.info.shopNameHelp"))).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.info.categoryHelp"))).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.info.whatsappHelp"))).toBeInTheDocument();
    expect(screen.getByPlaceholderText("98xxx xx097")).toHaveAttribute("type", "tel");
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();
  });

  it("posts the business info with the saved token and goes to the address step", async () => {
    localStorage.setItem("token", "tok123");
    api.post.mockResolvedValue({});
    renderAt(<InfoPage />);
    fill();
    go();
    await waitFor(() => expect(here()).toBe("/onboarding/address"));
    expect(api.post).toHaveBeenCalledWith(
      "/shop/onboarding/business-info",
      { shopName: "Fresh Mart", category: "Bakery", whatsapp: "9876543210" },
      { headers: { Authorization: "Bearer tok123" } }
    );
  });

  it("shows the saving state and disables the button while waiting", async () => {
    let done;
    api.post.mockReturnValue(new Promise((r) => (done = r)));
    renderAt(<InfoPage />);
    fill();
    go();
    const btn = await screen.findByRole("button", { name: new RegExp(T("onboarding.info.continueLoading").slice(0, 6)) });
    expect(btn).toBeDisabled();
    await act(async () => done({}));
  });

  it("shows the server's message when saving fails and stays on the page", async () => {
    api.post.mockRejectedValue({ response: { data: { message: "Shop name already taken" } } });
    renderAt(<InfoPage />);
    fill();
    go();
    expect(await screen.findByText("Shop name already taken")).toBeInTheDocument();
    expect(here).toBeDefined();
    expect(screen.queryByTestId("loc")).toBeNull();
  });

  // FIXED (was a known issue): the fallback error text key "onboarding.errors.submitFailed" does not exist in the language files,
  // so an owner sees the raw key when the server gives no message.
  it("shows readable text when the server gives no message", async () => {
    api.post.mockRejectedValue(new Error("network"));
    renderAt(<InfoPage />);
    fill();
    go();
    const box = await screen.findByText(/onboarding\.errors|failed|try/i);
    expect(raw(box)).toBe(false);
  });

  // FIXED (was a known issue): nothing is checked before sending. An empty shop name, category and number are posted as they are.
  it("does not send the form when it is empty", async () => {
    api.post.mockResolvedValue({});
    renderAt(<InfoPage />);
    go();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });

  // FIXED (was a known issue): the WhatsApp number is not checked (letters or a short number are accepted).
  it("does not accept a WhatsApp number that is not 10 digits", async () => {
    api.post.mockResolvedValue({});
    renderAt(<InfoPage />);
    fill();
    fireEvent.change(screen.getByPlaceholderText("98xxx xx097"), { target: { value: "abc" } });
    go();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("AddressPage (step 2)", () => {
  const fill = () => {
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.fullAddressPlaceholder")), { target: { value: "12 Anna Salai" } });
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.landmarkPlaceholder")), { target: { value: "Near temple" } });
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.cityPlaceholder")), { target: { value: "Madurai" } });
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.pincodePlaceholder")), { target: { value: "625001" } });
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.upiIdPlaceholder")), { target: { value: "ravi@upi" } });
  };
  const go = () => fireEvent.click(screen.getByRole("button", { name: T("onboarding.info.continue") }));

  it("shows the fields and Step 2", () => {
    renderAt(<AddressPage />);
    expect(screen.getByRole("heading", { name: T("onboarding.address.title") })).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.address.fullAddressHelp"))).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.address.upiIdHelp"))).toBeInTheDocument();
    expect(screen.getByPlaceholderText(T("onboarding.address.pincodePlaceholder"))).toHaveAttribute("type", "number");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
  });

  it("posts the address (landmark as 'area') and goes to branding", async () => {
    api.post.mockResolvedValue({});
    renderAt(<AddressPage />);
    fill();
    go();
    await waitFor(() => expect(here()).toBe("/onboarding/branding"));
    expect(api.post).toHaveBeenCalledWith("/shop/onboarding/address", {
      fullAddress: "12 Anna Salai",
      street: "",
      area: "Near temple",
      city: "Madurai",
      pincode: "625001",
      upiId: "ravi@upi",
    });
  });

  it("shows the server's message when saving fails", async () => {
    api.post.mockRejectedValue({ response: { data: { message: "Invalid pincode" } } });
    renderAt(<AddressPage />);
    fill();
    go();
    expect(await screen.findByText("Invalid pincode")).toBeInTheDocument();
    expect(screen.queryByTestId("loc")).toBeNull();
  });

  it("disables the button while saving", async () => {
    let done;
    api.post.mockReturnValue(new Promise((r) => (done = r)));
    renderAt(<AddressPage />);
    fill();
    go();
    await waitFor(() => expect(document.querySelector("button.w-full")).toBeDisabled());
    await act(async () => done({}));
  });

  // FIXED (was a known issue): the fallback error text key does not exist in the language files (the owner sees the raw key).
  it("shows readable text when the server gives no message", async () => {
    api.post.mockRejectedValue(new Error("network"));
    renderAt(<AddressPage />);
    fill();
    go();
    await waitFor(() => expect(document.querySelector("p.text-red-600")).not.toBeNull());
    expect(raw(document.querySelector("p.text-red-600"))).toBe(false);
  });

  // FIXED (was a known issue): no checks. A blank address and a pincode that is not 6 digits are sent.
  it("does not send a blank address", async () => {
    api.post.mockResolvedValue({});
    renderAt(<AddressPage />);
    go();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });
  it("does not accept a pincode that is not 6 digits", async () => {
    api.post.mockResolvedValue({});
    renderAt(<AddressPage />);
    fill();
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.address.pincodePlaceholder")), { target: { value: "12" } });
    go();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("BrandingPage (step 3)", () => {
  const go = () => fireEvent.click(screen.getByRole("button", { name: T("onboarding.info.continue") }));
  const file = (name = "logo.png", type = "image/png") => new File(["x"], name, { type });
  const pick = (f) => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [f] } });

  it("shows the logo upload, a 120 character bio and Instagram fields, and Step 3", () => {
    renderAt(<BrandingPage />);
    expect(screen.getByRole("heading", { name: T("onboarding.branding.title") })).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.branding.logoPlaceholder"))).toBeInTheDocument();
    expect(screen.getByPlaceholderText(T("onboarding.branding.shortBioPlaceholder"))).toHaveAttribute("maxlength", "120");
    expect(document.querySelector('input[type="file"]')).toHaveAttribute("accept", "image/*");
    expect(screen.getByText("Step 3 of 5")).toBeInTheDocument();
  });

  it("requires a logo and sends nothing without it", async () => {
    renderAt(<BrandingPage />);
    go();
    expect(await screen.findByText(T("onboarding.branding.logoRequired"))).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
    expect(document.querySelector("button.w-full")).toBeEnabled();
  });

  it("shows a preview after a logo is chosen", () => {
    renderAt(<BrandingPage />);
    pick(file());
    expect(screen.getByAltText(T("onboarding.branding.logo"))).toHaveAttribute("src", "blob:preview");
  });

  it("uploads logo, bio and Instagram as a form and goes to the location step", async () => {
    api.post.mockResolvedValue({});
    renderAt(<BrandingPage />);
    pick(file("shop.png"));
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.branding.shortBioPlaceholder")), { target: { value: "Fresh daily" } });
    fireEvent.change(screen.getByPlaceholderText(T("onboarding.branding.instagramIdPlaceholder")), { target: { value: "freshmart" } });
    go();
    await waitFor(() => expect(here()).toBe("/onboarding/location"));
    const [url, body, cfg] = api.post.mock.calls[0];
    expect(url).toBe("/shop/onboarding/branding");
    expect(body.get("logo").name).toBe("shop.png");
    expect(body.get("shortBio")).toBe("Fresh daily");
    expect(body.get("instagramId")).toBe("freshmart");
    expect(cfg.headers["Content-Type"]).toBe("multipart/form-data");
  });

  it("shows the server's message when the upload fails", async () => {
    api.post.mockRejectedValue({ response: { data: { message: "Logo too large" } } });
    renderAt(<BrandingPage />);
    pick(file());
    go();
    expect(await screen.findByText("Logo too large")).toBeInTheDocument();
  });

  // FIXED (was a known issue): the fallback error text key does not exist in the language files (the owner sees the raw key).
  it("shows readable text when the upload fails without a message", async () => {
    api.post.mockRejectedValue(new Error("network"));
    renderAt(<BrandingPage />);
    pick(file());
    go();
    await waitFor(() => expect(document.querySelector("p.text-red-600")).not.toBeNull());
    expect(raw(document.querySelector("p.text-red-600"))).toBe(false);
  });

  // FIXED (was a known issue): the type and size of the logo are not checked in the page (only the file picker filters images).
  it("does not accept a file that is not an image", async () => {
    api.post.mockResolvedValue({});
    renderAt(<BrandingPage />);
    pick(file("notes.pdf", "application/pdf"));
    go();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });
});

describe("LocationCapture", () => {
  const geo = (impl) => {
    Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition: vi.fn(impl) }, configurable: true });
    return navigator.geolocation.getCurrentPosition;
  };
  const errObj = (code) => ({ code, PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 });
  afterEach(() => {
    delete navigator.geolocation;
  });

  it("captures the location on load and reports 'lat,lng'", () => {
    const onLocation = vi.fn();
    const spy = geo((ok) => ok({ coords: { latitude: 13.0827, longitude: 80.2707 } }));
    render(<LocationCapture onLocation={onLocation} />);
    expect(onLocation).toHaveBeenCalledWith("13.0827,80.2707");
    expect(screen.getByText("13.08270, 80.27070")).toBeInTheDocument();
    expect(spy.mock.calls[0][2]).toEqual({ enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
  });

  it("hides the retry button once a location is captured", () => {
    geo((ok) => ok({ coords: { latitude: 1, longitude: 2 } }));
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a 'Capturing live location…' line while waiting", () => {
    geo(() => {});
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.getByText("Capturing live location…")).toBeInTheDocument();
  });

  it.each([
    [1, "locationPermissionDenied"],
    [2, "locationUnavailable"],
    [3, "locationTimeout"],
    [9, "locationCaptureFailed"],
  ])("shows the right message for error code %s", (code, key) => {
    geo((_, bad) => bad(errObj(code)));
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.getByText(T(`onboarding.location.${key}`))).toBeInTheDocument();
  });

  it("says so when the device cannot give a location", () => {
    delete navigator.geolocation;
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.getByText(T("onboarding.location.geolocationNotSupported"))).toBeInTheDocument();
  });

  it("retries when the retry button is pressed after a failure", () => {
    const spy = geo((_, bad) => bad(errObj(1)));
    render(<LocationCapture onLocation={vi.fn()} />);
    fireEvent.click(screen.getByRole("button"));
    expect(spy).toHaveBeenCalledTimes(2);
  });

  // FIXED (was a known issue): the retry button's tooltip uses a key (onboarding.location.retryLocationCapture) that does not exist.
  it("shows a readable tooltip on the retry button", () => {
    geo((_, bad) => bad(errObj(1)));
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.getByRole("button").getAttribute("title")).not.toMatch(/^onboarding\./);
  });

  // FIXED (was a known issue): "Capturing live location…" is fixed English text and is not translated.
  it("shows the 'capturing' line in Tamil when Tamil is chosen", async () => {
    await i18n.changeLanguage("ta");
    geo(() => {});
    render(<LocationCapture onLocation={vi.fn()} />);
    expect(screen.queryByText("Capturing live location…")).toBeNull();
  });
});

describe("LocationPage (step 4)", () => {
  const okGeo = () =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: vi.fn((ok) => ok({ coords: { latitude: 10.5, longitude: 78.25 } })) },
      configurable: true,
    });
  const noGeo = () =>
    Object.defineProperty(navigator, "geolocation", {
      value: { getCurrentPosition: vi.fn((_, bad) => bad({ code: 1, PERMISSION_DENIED: 1 })) },
      configurable: true,
    });
  const go = () => fireEvent.click(screen.getByRole("button", { name: "Continue →" }));
  const pick = () => fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [new File(["x"], "shop.jpg", { type: "image/jpeg" })] } });
  afterEach(() => delete navigator.geolocation);

  it("shows the photo upload, the location card and Step 4", () => {
    okGeo();
    renderAt(<LocationPage />);
    expect(screen.getByRole("heading", { name: T("onboarding.location.title") })).toBeInTheDocument();
    expect(screen.getByText(T("onboarding.location.shopPhotoPlaceholder"))).toBeInTheDocument();
    expect(screen.getByText("Step 4 of 5")).toBeInTheDocument();
  });

  it("shows a preview after a photo is chosen", () => {
    okGeo();
    renderAt(<LocationPage />);
    pick();
    expect(screen.getByAltText("Shop Front")).toHaveAttribute("src", "blob:preview");
  });

  it("uploads photo and GPS position and goes to UPI verification", async () => {
    okGeo();
    api.post.mockResolvedValue({});
    renderAt(<LocationPage />);
    pick();
    go();
    await waitFor(() => expect(here()).toBe("/onboarding/upi-verify"));
    const [url, body] = api.post.mock.calls[0];
    expect(url).toBe("/shop/onboarding/location-proof");
    expect(body.get("shopPhoto").name).toBe("shop.jpg");
    expect(body.get("gpsLocation")).toBe("10.5,78.25");
  });

  it("sends nothing when the photo is missing", async () => {
    okGeo();
    renderAt(<LocationPage />);
    go();
    await waitFor(() => expect(document.querySelector("p.text-red-600:not(.font-medium)")).not.toBeNull());
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends nothing when the location could not be captured", async () => {
    noGeo();
    renderAt(<LocationPage />);
    pick();
    go();
    await waitFor(() => expect(document.querySelectorAll("p.text-red-600").length).toBeGreaterThan(1));
    expect(api.post).not.toHaveBeenCalled();
  });

  it("shows the server's message when the upload fails", async () => {
    okGeo();
    api.post.mockRejectedValue({ response: { data: { message: "Photo too big" } } });
    renderAt(<LocationPage />);
    pick();
    go();
    expect(await screen.findByText("Photo too big")).toBeInTheDocument();
  });

  // FIXED (was a known issue): three texts used by this page do not exist in the language files, so the owner sees raw keys:
  // 'shopPhotoRequired', 'gpsLocationRequired' and 'uploadFailed'.
  it("shows a readable message when the photo is missing", async () => {
    okGeo();
    renderAt(<LocationPage />);
    go();
    const msg = await waitFor(() => {
      const el = [...document.querySelectorAll("p.text-red-600")].find((p) => p.className.includes("text-center"));
      expect(el).toBeTruthy();
      return el;
    });
    expect(raw(msg)).toBe(false);
  });
  it("shows a readable message when the location is missing", async () => {
    noGeo();
    renderAt(<LocationPage />);
    pick();
    go();
    const msg = await waitFor(() => {
      const el = [...document.querySelectorAll("p.text-red-600")].find((p) => p.className.includes("text-center"));
      expect(el).toBeTruthy();
      return el;
    });
    expect(raw(msg)).toBe(false);
  });

  // FIXED (was a known issue): the button texts "Continue →" and "Submitting... Moving to next step" are fixed English (not translated).
  it("shows the Continue button in Tamil when Tamil is chosen", async () => {
    okGeo();
    await i18n.changeLanguage("ta");
    renderAt(<LocationPage />);
    expect(screen.queryByRole("button", { name: "Continue →" })).toBeNull();
  });
});

describe("UpiVerifyPage (step 5)", () => {
  const finish = () => fireEvent.click(screen.getByRole("button", { name: T("onboarding.upi.finishOnboarding") }));
  const pick = (name = "pay.png", size = 100) => {
    const f = new File(["x"], name, { type: "image/png" });
    Object.defineProperty(f, "size", { value: size });
    fireEvent.change(document.querySelector('input[type="file"]'), { target: { files: [f] } });
  };

  it("asks for the UPI link and shows the QR and the Open UPI App button", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "upi://pay?pa=admin@upi&am=1" } });
    const open = vi.spyOn(window, "open").mockImplementation(() => {});
    renderAt(<UpiVerifyPage />);
    expect(await screen.findByTestId("qr")).toHaveAttribute("data-value", "upi://pay?pa=admin@upi&am=1");
    expect(api.get).toHaveBeenCalledWith("/shop/onboarding/upi-link");
    fireEvent.click(screen.getByRole("button", { name: T("onboarding.upi.openInApp") }));
    expect(open).toHaveBeenCalledWith("upi://pay?pa=admin@upi&am=1");
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
  });

  it("shows an error and no QR when the UPI link cannot be created", async () => {
    api.get.mockRejectedValue(new Error("x"));
    renderAt(<UpiVerifyPage />);
    expect(await screen.findByText(T("onboarding.upi.fetchUpiLinkFailed"))).toBeInTheDocument();
    expect(screen.queryByTestId("qr")).toBeNull();
  });

  it("shows the information banner and the accepted formats", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    renderAt(<UpiVerifyPage />);
    expect(screen.getAllByText(T("onboarding.upi.upiInfo")).length).toBeGreaterThan(0);
    expect(screen.getByText(T("onboarding.upi.upiRefundInfo"))).toBeInTheDocument();
    expect(document.querySelector('input[type="file"]')).toHaveAttribute("accept", "image/png, image/jpeg");
    await screen.findByTestId("qr");
  });

  it("shows the chosen file name", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    renderAt(<UpiVerifyPage />);
    pick("proof.png");
    expect(screen.getByText("proof.png")).toBeInTheDocument();
    await screen.findByTestId("qr");
  });

  it("asks for the screenshot when Finish is pressed without one", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    renderAt(<UpiVerifyPage />);
    finish();
    expect(toast.error).toHaveBeenCalledWith(T("onboarding.upi.uploadScreenshot"));
    expect(api.post).not.toHaveBeenCalled();
    await screen.findByTestId("qr");
  });

  it("uploads the screenshot, confirms and opens the owner dashboard", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    api.post.mockResolvedValue({});
    renderAt(<UpiVerifyPage />);
    pick("proof.png");
    finish();
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, body] = api.post.mock.calls[0];
    expect(url).toBe("/shop/onboarding/upi-verification");
    expect(body.get("screenshot").name).toBe("proof.png");
    expect(toast.loading).toHaveBeenCalledWith(T("onboarding.upi.submittingVerification"));
    await waitFor(() => expect(here()).toBe("/owner/home"), { timeout: 3000 });
  });

  it("shows a failure message and stays when the upload fails", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    api.post.mockRejectedValue(new Error("x"));
    renderAt(<UpiVerifyPage />);
    pick();
    finish();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(T("onboarding.upi.verificationFailed"), { id: "tid" }));
    expect(screen.queryByTestId("loc")).toBeNull();
  });

  // FIXED (was a known issue): the success message key 'onboarding.upi.verificationSubmitted' does not exist in the language files,
  // so the owner sees the raw key in the success toast.
  it("shows readable text in the success message", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    api.post.mockResolvedValue({});
    renderAt(<UpiVerifyPage />);
    pick();
    finish();
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(toast.success.mock.calls[0][0]).not.toMatch(/^onboarding\./);
  });

  // FIXED (was a known issue): the page says "max 2MB" but a bigger file is not refused.
  it("refuses a screenshot bigger than 2MB", async () => {
    api.get.mockResolvedValue({ data: { upiLink: "u" } });
    api.post.mockResolvedValue({});
    renderAt(<UpiVerifyPage />);
    pick("big.png", 5 * 1024 * 1024);
    finish();
    await new Promise((r) => setTimeout(r, 20));
    expect(api.post).not.toHaveBeenCalled();
  });
});

/* ================================================================== */
/* MODULE 10 - Dashboard onboarding modal (welcome tour + terms)       */
/* ================================================================== */
describe("OnboardingModal", () => {
  const slides = () => i18n.t("onboardingSlides", { returnObjects: true });
  const tall = () => {
    Object.defineProperty(HTMLElement.prototype, "scrollHeight", { configurable: true, get: () => 1000 });
    Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get: () => 400 });
  };
  afterEach(() => {
    delete HTMLElement.prototype.scrollHeight;
    delete HTMLElement.prototype.clientHeight;
  });
  const scrollBottom = () => {
    const el = document.querySelector(".overflow-y-auto");
    Object.defineProperty(el, "scrollTop", { value: 600, configurable: true });
    fireEvent.scroll(el);
  };
  const nextBtn = () => screen.getByRole("button", { name: T("onboardingModel.next") });
  const toTerms = () => fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.skip") }));

  it("opens on the first slide with welcome text, counter 1 / 6 and Back disabled", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    expect(screen.getByText(T("onboardingModel.welcome"))).toBeInTheDocument();
    expect(screen.getByText(slides()[0].title)).toBeInTheDocument();
    expect(screen.getByText(slides()[0].description)).toBeInTheDocument();
    expect(screen.getByText("1 / 6")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: T("onboardingModel.back") })).toBeDisabled();
  });

  it("shows each slide's pictures and highlight points", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    expect(screen.getAllByAltText("feature")).toHaveLength(slides()[0].images.length);
    expect(screen.getAllByText(T("onboardingModel.highlights"))).toHaveLength(slides()[0].images.length);
    slides()[0].images[0].points.forEach((p) => expect(screen.getByText(p)).toBeInTheDocument());
  });

  it("moves Next and Back through the five slides", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    slides().forEach((s, i) => {
      expect(screen.getByText(s.title)).toBeInTheDocument();
      expect(screen.getAllByAltText("feature")).toHaveLength(s.images.length);
      expect(screen.getByText(`${i + 1} / 6`)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.next") }));
    });
    expect(screen.getByText(T("onboardingTerms.title"))).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.back") }));
    expect(screen.getByText(slides()[4].title)).toBeInTheDocument();
  });

  it("Skip jumps straight to the terms and then disappears", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    toTerms();
    expect(screen.getByText("6 / 6")).toBeInTheDocument();
    expect(screen.getByText(T("onboardingTerms.title"))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: T("onboardingModel.skip") })).toBeNull();
  });

  it("holds Next until the owner has scrolled to the bottom of a long slide", () => {
    tall();
    render(<OnboardingModal onFinish={vi.fn()} />);
    expect(nextBtn()).toBeDisabled();
    scrollBottom();
    expect(nextBtn()).toBeEnabled();
    fireEvent.click(nextBtn());
    expect(screen.getByText("2 / 6")).toBeInTheDocument();
    expect(nextBtn()).toBeDisabled();
  });

  it("shows the whole terms: title, date, intro, fourteen sections and the acknowledgement", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    toTerms();
    expect(screen.getByText(T("onboardingTerms.effectiveDate"))).toBeInTheDocument();
    expect(screen.getByText(T("onboardingTerms.intro"))).toBeInTheDocument();
    expect(document.querySelectorAll("h2.text-2xl")).toHaveLength(14);
    expect(screen.getByText(T("onboardingTerms.acknowledge"))).toBeInTheDocument();
  });

  it("keeps Enter Dashboard disabled until the terms are accepted", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    toTerms();
    const enter = screen.getByRole("button", { name: T("onboardingModel.enterDashboard") });
    expect(enter).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(enter).toBeEnabled();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(enter).toBeDisabled();
  });

  it("saves the onboarding as completed, then calls onFinish", async () => {
    api.put.mockResolvedValue({});
    const onFinish = vi.fn();
    render(<OnboardingModal onFinish={onFinish} />);
    toTerms();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.enterDashboard") }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(api.put).toHaveBeenCalledWith("/shop/onboarding/status", { onboardingCompleted: true });
  });

  it("shows 'Loading...' on the button while saving", async () => {
    let done;
    api.put.mockReturnValue(new Promise((r) => (done = r)));
    render(<OnboardingModal onFinish={vi.fn()} />);
    toTerms();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.enterDashboard") }));
    expect(await screen.findByRole("button", { name: T("onboardingModel.loading") })).toBeInTheDocument();
    await act(async () => done({}));
  });

  // OBSERVATION: when saving fails the error is only logged and the owner is let in anyway; the tour will appear again
  // next time because it was never saved. Please confirm this is intended.
  it("lets the owner in even when saving fails (error only logged)", async () => {
    api.put.mockRejectedValue(new Error("x"));
    const onFinish = vi.fn();
    render(<OnboardingModal onFinish={onFinish} />);
    toTerms();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: T("onboardingModel.enterDashboard") }));
    await waitFor(() => expect(onFinish).toHaveBeenCalled());
    expect(console.error).toHaveBeenCalled();
  });

  it("switches the whole tour to Tamil and back", async () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
    expect(await screen.findByRole("button", { name: "EN" })).toBeInTheDocument();
    expect(screen.queryByText(T("onboardingModel.welcome", { lng: "en" }))).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    expect(await screen.findByText(T("onboardingModel.welcome", { lng: "en" }))).toBeInTheDocument();
  });

  // FIXED (was a known issue): the language button here does not save the choice (the step pages do), so after a refresh the tour is English again.
  it("remembers the language chosen in the tour", async () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
    await screen.findByRole("button", { name: "EN" });
    expect(localStorage.getItem("lang")).toBe("ta");
  });

  // FIXED (was a known issue): the "I agree" text is not linked to its checkbox, so clicking the words does not tick the box.
  it("ticks the box when the words 'I agree to the Terms' are clicked", () => {
    render(<OnboardingModal onFinish={vi.fn()} />);
    toTerms();
    fireEvent.click(screen.getByText(T("onboardingModel.accept")));
    expect(screen.getByRole("checkbox")).toBeChecked();
  });
});

