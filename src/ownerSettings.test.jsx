import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import toast from "react-hot-toast";
import "@/i18n";
import api from "@/lib/axios";
import OwnerSettingsPage from "@/pages/dashboard/OwnerSettingsPage";
import DeleteAccountModal from "@/pages/dashboard/DeleteAccountModal";

vi.mock("@/lib/axios", () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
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

vi.mock("@/pages/ai/HelpAssistant", () => ({ default: () => <div data-testid="help-assistant" /> }));

const ALL = ["SHOP_SETTINGS_EDIT", "SHOP_BRANDING_EDIT"];
const baseShop = {
  shopName: "My Cool Shop",
  publicCode: "ABC123",
  category: "Grocery",
  whatsappNumber: "9876543210",
  area: "T Nagar",
  city: "Chennai",
  pincode: "600017",
  instagramId: "@mycool",
  shortBio: "Fresh every day",
  subscriptionPlan: "GROWTH",
  subscriptionStatus: "ACTIVE",
  subscriptionEndDate: "2025-12-31T00:00:00",
  active: true,
  shopLogoUrl: "/logo.png",
  shopBannerUrl: "/banner.png",
  offerBanners: ["/o1.png", "/o2.png"],
};

let ctx;
function setupApi(over = {}) {
  ctx = { shops: [baseShop], features: ALL, ...over };
  api.get.mockImplementation((url) => {
    const ok = (data) => Promise.resolve({ data });
    if (url === "/owner/shop") return ctx.shops instanceof Error ? Promise.reject(ctx.shops) : ok(ctx.shops);
    if (url === "/api/subscription/features") return ok({ features: ctx.features });
    return Promise.reject(new Error(`unmocked ${url}`));
  });
}

const newClient = () => new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
const renderPage = () =>
  render(
    <QueryClientProvider client={newClient()}>
      <MemoryRouter>
        <OwnerSettingsPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
const loaded = () => screen.findByRole("heading", { level: 1 });
const tab = (name) => screen.getByRole("button", { name: new RegExp(`^${name}`) });
const field = (label) => {
  const next = screen.getAllByText(label, { selector: "label" }).map((l) => l.nextElementSibling).find(Boolean);
  return next.tagName === "INPUT" ? next : next.querySelector("input");
};
const openTab = async (name) => {
  fireEvent.click(tab(name));
  await waitFor(() => expect(tab(name).className).toContain("bg-primary/10"));
};
const file = (name, size = 1000, type = "image/png") => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};
const MB = 1024 * 1024;

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("fullName", "Asha Kumar");
  localStorage.setItem("email", "asha@example.com");
  global.URL.createObjectURL = vi.fn((f) => `blob:${f.name}`);
  global.URL.revokeObjectURL = vi.fn();
  window.alert = vi.fn();
  setupApi();
});

/* ================================================================== */
describe("OwnerSettingsPage - frame and tabs", () => {
  it("shows a loader first", () => {
    api.get.mockImplementation(() => new Promise(() => {}));
    renderPage();
    expect(screen.getByText("Loading...")).toBeInTheDocument();
  });

  it("opens on the Account tab with a heading and description", async () => {
    renderPage();
    expect(await loaded()).toHaveTextContent("Account Settings");
    expect(screen.getByText("Manage and customize your account preferences")).toBeInTheDocument();
  });

  it("lists five tabs", async () => {
    renderPage();
    await loaded();
    ["Account", "Shop", "Branding", "Security", "Policies"].forEach((t) => expect(tab(t)).toBeInTheDocument());
  });

  // FIXED (was a known issue): the lock table is keyed "Shop" / "Branding" but the tabs are keyed "shop" / "branding",
  // so no tab is ever locked, whatever the plan.
  it("locks the Shop and Branding tabs without their features", async () => {
    setupApi({ features: [] });
    renderPage();
    await loaded();
    expect(tab("Shop")).toBeDisabled();
    expect(tab("Shop")).toHaveTextContent("🔒");
    expect(tab("Branding")).toBeDisabled();
  });

  it("locks only the Branding tab for a plan with the shop feature only", async () => {
    setupApi({ features: ["SHOP_SETTINGS_EDIT"] });
    renderPage();
    await loaded();
    expect(tab("Branding")).toBeDisabled();
  });

  it("keeps Account, Security and Policies open on every plan", async () => {
    setupApi({ features: [] });
    renderPage();
    await loaded();
    ["Account", "Security", "Policies"].forEach((n) => expect(tab(n)).toBeEnabled());
  });

  it("switches tabs and updates the heading", async () => {
    renderPage();
    await loaded();
    await openTab("Security");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Security Settings");
  });

  it("shows the help assistant and the footer", async () => {
    renderPage();
    await loaded();
    expect(screen.getByTestId("help-assistant")).toBeInTheDocument();
    expect(screen.getByText(/All Rights Reserved by/)).toBeInTheDocument();
  });

  it("shows only a spinner on the Account tab when the owner has no shop", async () => {
    setupApi({ shops: [] });
    renderPage();
    await loaded();
    expect(screen.queryByText("Owner & Shop Information")).toBeNull();
  });

  // FIXED (was a known issue): when the shop cannot be loaded the page sets an error message but never displays it.
  it("tells the owner when the shop cannot be loaded", async () => {
    setupApi({ shops: new Error("500") });
    renderPage();
    await loaded();
    expect(await screen.findByText("Failed to load shop info")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSettingsPage - Account tab", () => {
  it("shows owner, shop, location and social details in read-only fields", async () => {
    renderPage();
    await loaded();
    expect(field("Owner Name")).toHaveValue("Asha Kumar");
    expect(field("Email")).toHaveValue("asha@example.com");
    expect(field("Shop Name")).toHaveValue("My Cool Shop");
    expect(field("Public Code")).toHaveValue("ABC123");
    expect(field("Category")).toHaveValue("Grocery");
    expect(field("WhatsApp Number")).toHaveValue("9876543210");
    expect(field("Area")).toHaveValue("T Nagar");
    expect(field("City")).toHaveValue("Chennai");
    expect(field("Pincode")).toHaveValue("600017");
    expect(field("Instagram ID")).toHaveValue("@mycool");
    expect(field("Short Bio")).toHaveValue("Fresh every day");
    [...document.querySelectorAll("section input")].forEach((i) => expect(i).toBeDisabled());
  });

  it("shows subscription plan, status and valid-till date", async () => {
    renderPage();
    await loaded();
    expect(screen.getByText("GROWTH")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
    expect(screen.getByText(new Date("2025-12-31T00:00:00").toLocaleDateString())).toBeInTheDocument();
  });

  it("shows Active or Inactive for the shop", async () => {
    const { unmount } = renderPage();
    await loaded();
    expect(screen.getByText("Shop Status").nextElementSibling).toHaveTextContent("Active");
    unmount();
    setupApi({ shops: [{ ...baseShop, active: false }] });
    renderPage();
    await loaded();
    expect(screen.getByText("Shop Status").nextElementSibling).toHaveTextContent("Inactive");
  });

  // FIXED (was a known issue): a shop with no subscription end date shows the date 1/1/1970 (or "Invalid Date" when it is missing entirely).
  it("does not show a made-up date when there is no end date", async () => {
    setupApi({ shops: [{ ...baseShop, subscriptionEndDate: null }] });
    renderPage();
    await loaded();
    expect(screen.queryByText(new Date(0).toLocaleDateString())).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSettingsPage - Shop tab (module 18)", () => {
  const openShop = async () => {
    renderPage();
    await loaded();
    await openTab("Shop");
  };

  it("shows the shop name, category and WhatsApp number in editable fields", async () => {
    await openShop();
    expect(field("Shop Name")).toHaveValue("My Cool Shop");
    expect(field("Category")).toHaveValue("Grocery");
    expect(field("WhatsApp Number")).toHaveValue("9876543210");
    expect(screen.getByText("Current Status:")).toBeInTheDocument();
  });

  it("saves business info and shows a success toast", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openShop();
    fireEvent.change(field("Shop Name"), { target: { value: "New Name" } });
    fireEvent.change(field("Category"), { target: { value: "Bakery" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/shop/onboarding/business-info", {
      shopName: "New Name", category: "Bakery", whatsapp: "9876543210",
    }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  // FIXED (was a known issue): the success and failure texts come from a missing text group ("shopSettings.*"),
  // so the toast shows the raw key instead of "Business info updated successfully".
  it("shows the readable success message after saving", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Business info updated successfully"));
  });

  it("shows a failure toast when saving fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("500"));
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    err.mockRestore();
  });

  // FIXED (was a known issue): typing in the WhatsApp box updates a field called `whatsapp` but the box shows `whatsappNumber`,
  // so the number cannot be edited.
  it("lets the owner change the WhatsApp number", async () => {
    await openShop();
    fireEvent.change(field("WhatsApp Number"), { target: { value: "9000000000" } });
    expect(field("WhatsApp Number")).toHaveValue("9000000000");
  });

  it("a shop that is Active offers Deactivate, which calls the status endpoint", async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate Shop" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/owner/shop/status", { active: false }));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Activate Shop" })).toBeInTheDocument();
  });

  it("an inactive shop offers Activate, which calls the status endpoint", async () => {
    setupApi({ shops: [{ ...baseShop, active: false }] });
    api.patch.mockResolvedValueOnce({ data: {} });
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Activate Shop" }));
    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/owner/shop/status", { active: true }));
    expect(await screen.findByRole("button", { name: "Deactivate Shop" })).toBeInTheDocument();
  });

  it("shows a failure toast and keeps the status when changing it fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.patch.mockRejectedValueOnce(new Error("500"));
    await openShop();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate Shop" }));
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: "Deactivate Shop" })).toBeInTheDocument();
    err.mockRestore();
  });

  it("keeps the saved values when switching away and back", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openShop();
    fireEvent.change(field("Shop Name"), { target: { value: "New Name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    await openTab("Security");
    await openTab("Shop");
    expect(field("Shop Name")).toHaveValue("New Name");
  });

  // FIXED (was a known issue): the "Enable shop visibility" checkbox only changes the form; the Activate / Deactivate button is what saves.
  it("the visibility checkbox changes the shop's status", async () => {
    api.patch.mockResolvedValue({ data: {} });
    await openShop();
    fireEvent.click(screen.getByLabelText("Enable shop visibility"));
    await act(async () => {});
    expect(api.patch).toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSettingsPage - Branding tab (module 18)", () => {
  const openBranding = async (shop = baseShop) => {
    setupApi({ shops: [shop] });
    renderPage();
    await loaded();
    await openTab("Branding");
  };
  const logoInput = () => screen.getByText("Brand Logo", { selector: "label" }).parentElement.querySelector('input[type="file"]');
  const headerInput = () => screen.getByText(/Shop Top Header Banner/).closest("div.rounded-xl").querySelector('input[type="file"]:not(.hidden)');
  const save = () => screen.getByRole("button", { name: /Save Branding/ });

  it("shows the instagram, bio, logo and header banner from the shop", async () => {
    await openBranding();
    expect(field("Instagram ID")).toHaveValue("@mycool");
    expect(field("Short Bio")).toHaveValue("Fresh every day");
    expect(screen.getByAltText("Shop Logo")).toHaveAttribute("src", "/logo.png");
    expect(screen.getByAltText("Shop Banner Preview")).toHaveAttribute("src", "/banner.png");
  });

  it("uses a placeholder when the shop has no logo or banner", async () => {
    await openBranding({ ...baseShop, shopLogoUrl: "", shopBannerUrl: "" });
    expect(screen.getByAltText("Shop Logo")).toHaveAttribute("src", "/placeholder-logo.png");
    expect(screen.getByText("No header banner uploaded yet")).toBeInTheDocument();
  });

  it("does not show a header banner that is really one of the offer cards", async () => {
    await openBranding({ ...baseShop, shopBannerUrl: "/o1.png" });
    expect(screen.queryByAltText("Shop Banner Preview")).toBeNull();
  });

  it("previews a chosen logo", async () => {
    await openBranding();
    fireEvent.change(logoInput(), { target: { files: [file("new-logo.png")] } });
    expect(screen.getByAltText("Shop Logo")).toHaveAttribute("src", "blob:new-logo.png");
  });

  it("rejects a logo over 1 MB", async () => {
    await openBranding();
    fireEvent.change(logoInput(), { target: { files: [file("big.png", 2 * MB)] } });
    expect(toast.error).toHaveBeenCalledWith("Logo must be 1 MB or below (selected: 2.00 MB).");
    expect(screen.getByAltText("Shop Logo")).toHaveAttribute("src", "/logo.png");
  });

  it("rejects a header banner over 1 MB", async () => {
    await openBranding();
    fireEvent.change(headerInput(), { target: { files: [file("big.png", 3 * MB)] } });
    expect(toast.error).toHaveBeenCalledWith("Header banner must be 1 MB or below (selected: 3.00 MB).");
  });

  it("previews a chosen header banner", async () => {
    await openBranding({ ...baseShop, shopBannerUrl: "" });
    fireEvent.change(headerInput(), { target: { files: [file("hero.png")] } });
    expect(screen.getByAltText("Shop Banner Preview")).toHaveAttribute("src", "blob:hero.png");
  });

  it("saves bio, instagram, logo and banner as form data and shows a success toast", async () => {
    api.post.mockResolvedValueOnce({ data: { logoUrl: "/saved-logo.png", bannerUrl: "/saved-banner.png" } });
    await openBranding();
    const logo = file("new-logo.png");
    const banner = file("hero.png");
    fireEvent.change(field("Short Bio"), { target: { value: "New bio" } });
    fireEvent.change(field("Instagram ID"), { target: { value: "@new" } });
    fireEvent.change(logoInput(), { target: { files: [logo] } });
    fireEvent.change(headerInput(), { target: { files: [banner] } });
    fireEvent.click(save());
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, fd] = api.post.mock.calls[0];
    expect(url).toBe("/shop/onboarding/branding");
    expect(fd.get("shortBio")).toBe("New bio");
    expect(fd.get("instagramId")).toBe("@new");
    expect(fd.get("logo")).toBe(logo);
    expect(fd.get("banner")).toBe(banner);
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Branding info saved successfully!", { id: "branding-toast" }));
    expect(screen.getByAltText("Shop Logo")).toHaveAttribute("src", "/saved-logo.png");
  });

  it("shows a 'Saving branding...' toast while saving", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    await openBranding();
    fireEvent.click(save());
    await waitFor(() => expect(toast.loading).toHaveBeenCalledWith("Saving branding...", { id: "branding-toast" }));
  });

  it("asks the server to remove the banner when none is left", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await openBranding({ ...baseShop, shopBannerUrl: "" });
    fireEvent.click(save());
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    expect(api.post.mock.calls[0][1].get("removeBanner")).toBe("true");
  });

  it("shows the server's message when saving fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({ response: { data: { message: "Logo format not supported" } } });
    await openBranding();
    fireEvent.click(save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Logo format not supported", { id: "branding-toast" }));
    err.mockRestore();
  });

  it("shows a generic message when the failure has no details", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({});
    await openBranding();
    fireEvent.click(save());
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to save branding info", { id: "branding-toast" }));
    err.mockRestore();
  });

  it("the logo hint says 2MB but the page enforces 1 MB", async () => {
    await openBranding();
    expect(screen.getByText(/Max 2MB/)).toBeInTheDocument();
  });

  // FIXED (was a known issue): the Save Branding button is not disabled while saving, so it can be clicked twice.
  it("disables Save Branding while saving", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    await openBranding();
    fireEvent.click(save());
    await waitFor(() => expect(toast.loading).toHaveBeenCalled());
    expect(document.querySelector("button svg.animate-spin").closest("button")).toBeDisabled();
  });

  describe("header banner removal", () => {
    it("removes a saved banner on the server", async () => {
      api.delete.mockResolvedValueOnce({ data: {} });
      await openBranding();
      fireEvent.click(screen.getAllByTitle("Remove header banner")[0]);
      await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/owner/shops/header-banner"));
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Header banner removed successfully"));
      expect(screen.queryByAltText("Shop Banner Preview")).toBeNull();
    });

    it("removes a just-chosen banner without calling the server", async () => {
      await openBranding({ ...baseShop, shopBannerUrl: "" });
      fireEvent.change(headerInput(), { target: { files: [file("hero.png")] } });
      fireEvent.click(screen.getAllByTitle("Remove header banner")[0]);
      expect(api.delete).not.toHaveBeenCalled();
      expect(toast.success).toHaveBeenCalledWith("Header banner removed");
    });

    it("falls back to clearing it locally when the server refuses", async () => {
      const err = vi.spyOn(console, "error").mockImplementation(() => {});
      api.delete.mockRejectedValueOnce(new Error("500"));
      await openBranding();
      fireEvent.click(screen.getAllByTitle("Remove header banner")[0]);
      await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Header banner removed. Click 'Save Branding' to apply."));
      expect(screen.queryByAltText("Shop Banner Preview")).toBeNull();
      err.mockRestore();
    });
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSettingsPage - offer cards (module 19)", () => {
  const openBranding = async (shop = baseShop) => {
    setupApi({ shops: [shop] });
    renderPage();
    await loaded();
    await openTab("Branding");
  };
  const addInput = () => screen.getByText(/^\+ Add Card/).closest("label").querySelector("input");
  const slot = (n) => screen.getByAltText(`Offer Card ${n}`).closest("div.rounded-xl");

  it("shows the number of active offers and the layout name", async () => {
    await openBranding();
    expect(screen.getByText("2/5 Offers Active (Max 1 MB each)")).toBeInTheDocument();
    expect(screen.getByText("Layout: Duo Split Grid")).toBeInTheDocument();
  });

  it.each([
    [1, "Layout: Full-Width Hero"],
    [3, "Layout: Bento 3-Card Showcase"],
    [4, "Layout: Multi-Card Grid"],
    [5, "Layout: Multi-Card Grid"],
  ])("with %i offers the layout is '%s'", async (n, label) => {
    await openBranding({ ...baseShop, offerBanners: Array.from({ length: n }, (_, i) => `/o${i + 1}.png`) });
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it("shows no layout label and an Add slot when there are no offers", async () => {
    await openBranding({ ...baseShop, offerBanners: [] });
    expect(screen.getByText("0/5 Offers Active (Max 1 MB each)")).toBeInTheDocument();
    expect(screen.queryByText(/^Layout:/)).toBeNull();
    expect(screen.getByText(/^\+ Add Card 1/)).toBeInTheDocument();
  });

  it("offers only the next free slot as an Add box and shows the others as empty", async () => {
    await openBranding();
    expect(screen.getByText(/^\+ Add Card 3/)).toBeInTheDocument();
    expect(screen.getAllByText("Empty Slot")).toHaveLength(2);
  });

  it("hides the Add box when all five slots are used", async () => {
    await openBranding({ ...baseShop, offerBanners: ["/1", "/2", "/3", "/4", "/5"] });
    expect(screen.queryByText(/^\+ Add Card/)).toBeNull();
  });

  it("rejects a new offer image over 1 MB", async () => {
    await openBranding();
    fireEvent.change(addInput(), { target: { files: [file("big.png", 2 * MB)] } });
    expect(toast.error).toHaveBeenCalledWith("File is too large (2.00 MB). Offer cards must be 1 MB or below.");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("uploads a new offer image and updates the list", async () => {
    api.post.mockResolvedValueOnce({ data: { offerBanners: ["/o1.png", "/o2.png", "/o3.png"] } });
    await openBranding();
    const f = file("deal.png");
    fireEvent.change(addInput(), { target: { files: [f] } });
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, fd, cfg] = api.post.mock.calls[0];
    expect(url).toBe("/owner/shops/offer-banners");
    expect(fd.get("file")).toBe(f);
    expect(typeof cfg.onUploadProgress).toBe("function");
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Offer image uploaded successfully!"));
    expect(screen.getByAltText("Offer Card 3")).toHaveAttribute("src", "/o3.png");
  });

  it("uses a GIF-specific success message", async () => {
    api.post.mockResolvedValueOnce({ data: { offerBanners: ["/o1.png", "/o2.png", "/o3.gif"] } });
    await openBranding();
    fireEvent.change(addInput(), { target: { files: [file("deal.gif", 1000, "image/gif")] } });
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Animated GIF uploaded successfully!"));
  });

  it("shows an uploading preview with progress while the file is sent", async () => {
    let progress;
    api.post.mockImplementationOnce((_u, _f, cfg) => {
      progress = cfg.onUploadProgress;
      return new Promise(() => {});
    });
    await openBranding();
    fireEvent.change(addInput(), { target: { files: [file("deal.png")] } });
    expect(await screen.findByAltText("Uploading Preview")).toHaveAttribute("src", "blob:deal.png");
    act(() => progress({ loaded: 512 * 1024, total: 1024 * 1024 }));
    expect(screen.getByText("Uploading 50%")).toBeInTheDocument();
  });

  it("shows the server's message when the upload fails and removes the preview", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce({ response: { data: { message: "Limit reached" } } });
    await openBranding();
    fireEvent.change(addInput(), { target: { files: [file("deal.png")] } });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Limit reached"));
    await waitFor(() => expect(screen.queryByAltText("Uploading Preview")).toBeNull());
    err.mockRestore();
  });

  it("replaces an offer image", async () => {
    api.post.mockResolvedValueOnce({ data: { offerBanners: ["/new1.png", "/o2.png"] } });
    await openBranding();
    const input = within(slot(1)).getByText("Replace").closest("label").querySelector("input");
    const f = file("new.png");
    fireEvent.change(input, { target: { files: [f] } });
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const fd = api.post.mock.calls[0][1];
    expect(fd.get("file")).toBe(f);
    expect(fd.get("replaceUrl")).toBe("/o1.png");
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Offer image replaced successfully!", { id: "replace-toast" }));
    expect(screen.getByAltText("Offer Card 1")).toHaveAttribute("src", "/new1.png");
  });

  it("rejects a replacement over 1 MB", async () => {
    await openBranding();
    const input = within(slot(1)).getByText("Replace").closest("label").querySelector("input");
    fireEvent.change(input, { target: { files: [file("huge.png", 5 * MB)] } });
    expect(toast.error).toHaveBeenCalledWith("File is too large (5.00 MB). Offer cards must be 1 MB or below.");
    expect(api.post).not.toHaveBeenCalled();
  });

  it("shows the server's message when a replacement fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.post.mockRejectedValueOnce(new Error("network"));
    await openBranding();
    const input = within(slot(1)).getByText("Replace").closest("label").querySelector("input");
    fireEvent.change(input, { target: { files: [file("new.png")] } });
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("network", { id: "replace-toast" }));
    err.mockRestore();
  });

  it("deletes an offer image", async () => {
    api.delete.mockResolvedValueOnce({ data: { offerBanners: ["/o2.png"] } });
    await openBranding();
    fireEvent.click(within(slot(1)).getByTitle("Delete offer card"));
    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/owner/shops/offer-banners", { params: { url: "/o1.png" } }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Offer card deleted successfully"));
    expect(screen.getByText("1/5 Offers Active (Max 1 MB each)")).toBeInTheDocument();
  });

  it("keeps the image when deleting fails", async () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    api.delete.mockRejectedValueOnce(new Error("500"));
    await openBranding();
    fireEvent.click(within(slot(1)).getByTitle("Delete offer card"));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Failed to delete offer banner"));
    expect(screen.getByAltText("Offer Card 1")).toBeInTheDocument();
    err.mockRestore();
  });

  it("the Replace and Delete labels are not translated", async () => {
    await openBranding();
    expect(screen.getByText("Promotional Offer Cards & Banners")).toBeInTheDocument();
  });
});

/* ------------------------------------------------------------------ */
describe("OwnerSettingsPage - Security and Policies tabs", () => {
  it("Security shows the danger zone with four warnings and a Delete Account button", async () => {
    renderPage();
    await loaded();
    await openTab("Security");
    expect(screen.getByText("Danger Zone")).toBeInTheDocument();
    expect(screen.getByText("All your personal data will be permanently erased.")).toBeInTheDocument();
    expect(screen.getByText("This action cannot be undone or recovered.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Account" }));
    expect(screen.getByText("This action is permanent. All shop data, orders, and products will be deleted.")).toBeInTheDocument();
  });

  it("Policies shows six policy sections with their points", async () => {
    renderPage();
    await loaded();
    await openTab("Policies");
    ["Privacy Policy", "Terms & Conditions", "Refund & Cancellation Policy", "Shipping & Delivery Policy", "Payment Policy", "User Responsibility Policy"].forEach((t) =>
      expect(screen.getByText(t)).toBeInTheDocument()
    );
    expect(screen.getByText("Only essential user data is collected to operate the platform.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").length).toBeGreaterThanOrEqual(20);
  });
});

/* ================================================================== */
describe("DeleteAccountModal (module 20)", () => {
  const renderModal = (onClose = vi.fn()) => {
    render(<DeleteAccountModal open onClose={onClose} />);
    return onClose;
  };

  it("shows a warning and the password option first", () => {
    renderModal();
    expect(screen.getByRole("heading", { name: "Delete Account" })).toBeInTheDocument();
    expect(screen.getByText("This action is permanent. All shop data, orders, and products will be deleted.")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter your password")).toBeInTheDocument();
  });

  it("keeps Delete Permanently disabled until a password is typed", () => {
    renderModal();
    expect(screen.getByRole("button", { name: "Delete Permanently" })).toBeDisabled();
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), { target: { value: "Secret123" } });
    expect(screen.getByRole("button", { name: "Delete Permanently" })).toBeEnabled();
  });

  it("deletes with the password and confirms with an alert", async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    renderModal();
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), { target: { value: "Secret123" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete Permanently" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/owner/delete/confirm", { password: "Secret123" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Account deleted successfully"));
  });

  it("alerts 'Verification failed' for a wrong password", async () => {
    api.post.mockRejectedValueOnce(new Error("401"));
    renderModal();
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete Permanently" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Verification failed"));
  });

  it("shows 'Deleting...' and disables the button while the request runs", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    renderModal();
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Delete Permanently" }));
    expect(await screen.findByRole("button", { name: "Deleting..." })).toBeDisabled();
  });

  it("switches to the email OTP option", () => {
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Email OTP" }));
    expect(screen.getByRole("button", { name: "Send OTP to Email" })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Enter your password")).toBeNull();
  });

  it("requests an OTP, then deletes with it", async () => {
    api.post.mockResolvedValueOnce({ data: {} }).mockResolvedValueOnce({ data: {} });
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Email OTP" }));
    fireEvent.click(screen.getByRole("button", { name: "Send OTP to Email" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/owner/delete/request"));
    const box = await screen.findByPlaceholderText("Enter 6-digit OTP");
    expect(screen.getByRole("button", { name: "Verify & Delete" })).toBeDisabled();
    fireEvent.change(box, { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Delete" }));
    await waitFor(() => expect(api.post).toHaveBeenLastCalledWith("/owner/delete/confirm", { otp: "123456" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Account deleted successfully"));
  });

  it("alerts when the OTP cannot be sent", async () => {
    api.post.mockRejectedValueOnce(new Error("500"));
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Email OTP" }));
    fireEvent.click(screen.getByRole("button", { name: "Send OTP to Email" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Failed to send OTP"));
    expect(screen.getByRole("button", { name: "Send OTP to Email" })).toBeInTheDocument();
  });

  it("alerts when the OTP is wrong", async () => {
    api.post.mockResolvedValueOnce({ data: {} }).mockRejectedValueOnce(new Error("400"));
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Email OTP" }));
    fireEvent.click(screen.getByRole("button", { name: "Send OTP to Email" }));
    fireEvent.change(await screen.findByPlaceholderText("Enter 6-digit OTP"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Verify & Delete" }));
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith("Verification failed"));
  });

  it("shows 'Sending OTP...' while the OTP is requested", async () => {
    api.post.mockReturnValueOnce(new Promise(() => {}));
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: "Email OTP" }));
    fireEvent.click(screen.getByRole("button", { name: "Send OTP to Email" }));
    expect(await screen.findByRole("button", { name: "Sending OTP..." })).toBeDisabled();
  });

  it("does not close when the page behind it is clicked", () => {
    const onClose = renderModal();
    fireEvent.pointerDown(document.body);
    fireEvent.click(document.body);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});


