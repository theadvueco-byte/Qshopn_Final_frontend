import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import i18n from "@/i18n";
import api from "@/lib/axios";
import Header from "@/components/Header";
import HeroSection from "@/components/HeroSection";
import HowItWorks from "@/components/HowItWorks";
import WhyQshopn from "@/components/WhyQshopn";
import PricingSection from "@/components/PricingSection";
import ContactSection from "@/components/ContactSection";
import WhatsAppQuery from "@/components/WhatsAppQuery";
import Footer from "@/components/Footer";
import Launch from "@/pages/Launch";
import Terms from "@/components/Terms";
import Privacy from "@/components/Privacy";
import Refund from "@/components/Refund";

vi.mock("@/lib/axios", () => ({ default: { post: vi.fn(), get: vi.fn() } }));

const T = (k, o) => i18n.t(k, o);
const R = (ui) => render(<MemoryRouter>{ui}</MemoryRouter>);

beforeEach(async () => {
  vi.clearAllMocks();
  localStorage.clear();
  await i18n.changeLanguage("en");
  vi.spyOn(window, "alert").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

/* ================================================================== */
/* MODULE 1 - Landing page                                             */
/* ================================================================== */
describe("Landing - Header", () => {
  it("shows the logo and the four section links (desktop)", () => {
    R(<Header />);
    expect(screen.getByAltText("Qshopn Logo")).toHaveAttribute("src", "/qshopn.png");
    const nav = document.querySelector("nav");
    expect(within(nav).getByText(T("nav.howItWorks"))).toHaveAttribute("href", "#how-it-works");
    expect(within(nav).getByText(T("nav.pricing"))).toHaveAttribute("href", "#pricing");
    expect(within(nav).getByText(T("nav.why"))).toHaveAttribute("href", "#why-qshopn");
    expect(within(nav).getByText(T("nav.contact"))).toHaveAttribute("href", "#contact");
  });

  it("links Sign in to /login and Sign up free to /register", () => {
    R(<Header />);
    expect(screen.getByText(T("auth.signIn")).closest("a")).toHaveAttribute("href", "/login");
    screen.getAllByText(T("auth.signUpFree")).forEach((b) => expect(b.closest("a")).toHaveAttribute("href", "/register"));
  });

  it("switches language with EN / தமிழ் and remembers it", async () => {
    R(<Header />);
    fireEvent.click(screen.getByRole("button", { name: "தமிழ்" }));
    await waitFor(() => expect(i18n.language).toBe("ta"));
    expect(localStorage.getItem("lang")).toBe("ta");
    expect(screen.getByRole("button", { name: "தமிழ்" }).className).toContain("bg-white");
    fireEvent.click(screen.getByRole("button", { name: "EN" }));
    await waitFor(() => expect(i18n.language).toBe("en"));
    expect(localStorage.getItem("lang")).toBe("en");
  });

  it("opens the phone menu with links and language, and closes it with the same button", () => {
    R(<Header />);
    const toggle = document.querySelector("button.ml-1");
    expect(document.querySelector(".lg\\:hidden.border-t")).toBeNull();
    fireEvent.click(toggle);
    const menu = document.querySelector(".lg\\:hidden.border-t");
    expect(within(menu).getByText(T("nav.pricing"))).toBeInTheDocument();
    expect(within(menu).getByText(T("common.language"))).toBeInTheDocument();
    fireEvent.click(toggle);
    expect(document.querySelector(".lg\\:hidden.border-t")).toBeNull();
  });

  it("closes the phone menu after a link is chosen", () => {
    R(<Header />);
    fireEvent.click(document.querySelector("button.ml-1"));
    const menu = document.querySelector(".lg\\:hidden.border-t");
    fireEvent.click(within(menu).getByText(T("nav.contact")));
    expect(document.querySelector(".lg\\:hidden.border-t")).toBeNull();
  });

  it("changing language in the phone menu also closes it", async () => {
    R(<Header />);
    fireEvent.click(document.querySelector("button.ml-1"));
    const menu = document.querySelector(".lg\\:hidden.border-t");
    fireEvent.click(within(menu).getByRole("button", { name: "தமிழ்" }));
    await waitFor(() => expect(i18n.language).toBe("ta"));
    expect(document.querySelector(".lg\\:hidden.border-t")).toBeNull();
  });
});

describe("Landing - Hero", () => {
  it("shows the announcement, two title lines, description and the three highlights", () => {
    R(<HeroSection />);
    expect(screen.getByText(T("hero.announcement"))).toBeInTheDocument();
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toContain(T("hero.titleLine1"));
    expect(h1.textContent).toContain(T("hero.titleLine2"));
    expect(screen.getByText(T("hero.description"))).toBeInTheDocument();
    [T("hero.noApp"), T("hero.noLogin"), T("hero.qrShop")].forEach((s) => expect(screen.getByText(s)).toBeInTheDocument());
    expect(screen.getByAltText("Hero")).toHaveAttribute("src", "/launch/hero_img.png");
  });

  it("Create Your Shop Free goes to /register and 'See How It Works' to the How it works section", () => {
    R(<HeroSection />);
    expect(screen.getByText(T("hero.createShop")).closest("a")).toHaveAttribute("href", "/register");
    expect(screen.getByText(T("hero.howItWorks")).closest("a")).toHaveAttribute("href", "#how-it-works");
  });

  it("stacks the two buttons in one column in Tamil", async () => {
    await i18n.changeLanguage("ta");
    R(<HeroSection />);
    const row = screen.getByText(T("hero.createShop")).closest("div.mt-7");
    expect(row.className).not.toContain("sm:flex-row");
  });
});

describe("Landing - How it works", () => {
  it("has the section anchor, title, subtitle and the six steps", () => {
    R(<HowItWorks />);
    expect(document.getElementById("how-it-works")).not.toBeNull();
    expect(screen.getByText(T("how.title"))).toBeInTheDocument();
    expect(screen.getByText(T("how.subtitle"))).toBeInTheDocument();
    ["account", "setup", "share", "order", "analytics", "chat"].forEach((k) => {
      expect(screen.getByText(T(`how.steps.${k}.title`))).toBeInTheDocument();
      expect(screen.getByText(T(`how.steps.${k}.desc`))).toBeInTheDocument();
    });
    expect(document.querySelectorAll("h3")).toHaveLength(6);
  });
});

describe("Landing - Why Qshopn", () => {
  it("has the section anchor, title and three blocks with pictures", () => {
    R(<WhyQshopn />);
    expect(document.getElementById("why-qshopn")).not.toBeNull();
    expect(screen.getByText(T("why.title"))).toBeInTheDocument();
    ["block1", "block2", "block3"].forEach((b) => {
      expect(screen.getByText(T(`why.${b}.title`))).toBeInTheDocument();
      expect(screen.getByText(T(`why.${b}.desc`))).toBeInTheDocument();
    });
    ["Online Shop Preview", "Customer Browsing Products", "Owner Dashboard"].forEach((a) => expect(screen.getByAltText(a)).toBeInTheDocument());
  });
});

describe("Landing - Pricing", () => {
  const plans = () => [...document.querySelectorAll("h3.text-xl")].map((h) => h.textContent);
  const card = (name) => screen.getByText(name, { selector: "h3" }).closest("div.rounded-2xl");

  it("shows the four plans in order", () => {
    R(<PricingSection />);
    expect(document.getElementById("pricing")).not.toBeNull();
    expect(plans()).toEqual(["Free Trial", "Retail", "Growth", "Business"]);
  });

  it("shows each price and period", () => {
    R(<PricingSection />);
    expect(within(card("Free Trial")).getByText("₹0")).toBeInTheDocument();
    expect(within(card("Free Trial")).getByText("30 days")).toBeInTheDocument();
    expect(within(card("Retail")).getByText("₹199")).toBeInTheDocument();
    expect(within(card("Growth")).getByText("₹299")).toBeInTheDocument();
    expect(within(card("Business")).getByText("₹2999")).toBeInTheDocument();
    expect(within(card("Business")).getByText("/ year")).toBeInTheDocument();
  });

  it("lists six features per plan", () => {
    R(<PricingSection />);
    plans().forEach((p) => expect(card(p).querySelectorAll("li")).toHaveLength(6));
    expect(within(card("Free Trial")).getByText("Add up to 5 products")).toBeInTheDocument();
    expect(within(card("Business")).getByText("Unlimited products & orders")).toBeInTheDocument();
  });

  it("shows the badges, highlights Growth and shows the yearly plan per month", () => {
    R(<PricingSection />);
    expect(within(card("Free Trial")).getByText("FREE")).toBeInTheDocument();
    expect(within(card("Growth")).getByText("POPULAR")).toBeInTheDocument();
    expect(card("Growth").className).toContain("ring-primary");
    expect(card("Retail").className).not.toContain("ring-primary");
    expect(within(card("Business")).getByText("BEST VALUE")).toBeInTheDocument();
    expect(within(card("Business")).getByText("₹249.9 / month effective")).toBeInTheDocument();
    expect(Math.round((2999 / 12) * 10) / 10).toBe(249.9);
  });

  it("has a Get Started button on every plan", () => {
    R(<PricingSection />);
    expect(screen.getAllByRole("button", { name: "Get Started" })).toHaveLength(4);
  });

  // FIXED (was a known issue): the Get Started buttons are not linked to anything. Clicking does nothing, so a visitor who wants a plan
  // cannot start from here (they must use the header or hero button).
  it("takes the visitor to registration when Get Started is clicked", () => {
    R(<PricingSection />);
    expect(screen.getAllByRole("button", { name: "Get Started" })[0].closest("a")).toHaveAttribute("href", "/register");
  });

  // FIXED (was a known issue): the landing page calls the ₹299 plan "Starter" but the app and server call it "GROWTH".
  it("uses the same plan names as the owner dashboard", () => {
    R(<PricingSection />);
    expect(plans()).toContain("Growth");
  });

  // FIXED (was a known issue): the pricing section is fixed English text (plan names, features, button) and is not translated.
  it("shows the pricing section in Tamil when Tamil is chosen", async () => {
    await i18n.changeLanguage("ta");
    R(<PricingSection />);
    expect(screen.queryByText("Get Started")).toBeNull();
  });
});

describe("Landing - Questions, call-back form and call to action", () => {
  it("shows the FAQ title and its four questions closed", () => {
    R(<ContactSection />);
    expect(document.getElementById("contact")).not.toBeNull();
    const qs = T("faq.questions", { returnObjects: true });
    expect(qs).toHaveLength(4);
    qs.forEach((q) => {
      expect(screen.getByText(q.q)).toBeInTheDocument();
      expect(screen.queryByText(q.a)).toBeNull();
    });
  });

  it("opens and closes each answer on click, independently", () => {
    R(<ContactSection />);
    const qs = T("faq.questions", { returnObjects: true });
    fireEvent.click(screen.getByText(qs[0].q));
    fireEvent.click(screen.getByText(qs[2].q));
    expect(screen.getByText(qs[0].a)).toBeInTheDocument();
    expect(screen.getByText(qs[2].a)).toBeInTheDocument();
    expect(screen.queryByText(qs[1].a)).toBeNull();
    fireEvent.click(screen.getByText(qs[0].q));
    expect(screen.queryByText(qs[0].a)).toBeNull();
  });

  it("the call to action links to /register", () => {
    R(<ContactSection />);
    expect(screen.getByText(T("contact.ctaTitle"))).toBeInTheDocument();
    expect(screen.getByText(T("contact.startShop")).closest("a")).toHaveAttribute("href", "/register");
  });
});

describe("Landing - WhatsApp call-back form", () => {
  const box = () => screen.getByPlaceholderText(T("contact.phonePlaceholder"));
  const submit = () => fireEvent.submit(box().closest("form"));

  it("starts with only the phone box and a Continue button", () => {
    R(<WhatsAppQuery />);
    expect(screen.getByText(T("contact.title"))).toBeInTheDocument();
    expect(box()).toHaveAttribute("type", "tel");
    expect(box()).toBeRequired();
    expect(screen.getByRole("button", { name: T("contact.continue") })).toBeInTheDocument();
    expect(screen.queryByPlaceholderText(T("contact.messagePlaceholder"))).toBeNull();
  });

  it("rejects a number shorter than 10 characters", () => {
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "12345" } });
    submit();
    expect(window.alert).toHaveBeenCalledWith(T("contact.invalidPhone"));
    expect(screen.queryByPlaceholderText(T("contact.messagePlaceholder"))).toBeNull();
  });

  it("moves to step 2 with a message box and 'Request Callback'", () => {
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "9876543210" } });
    submit();
    expect(screen.getByPlaceholderText(T("contact.messagePlaceholder"))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: T("contact.requestCallback") })).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("sends the phone and message, confirms and resets the form", async () => {
    api.post.mockResolvedValue({});
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "9876543210" } });
    submit();
    fireEvent.change(screen.getByPlaceholderText(T("contact.messagePlaceholder")), { target: { value: "Call me" } });
    submit();
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith(T("contact.success")));
    expect(api.post).toHaveBeenCalledWith("/api/public/support/contact", { phone: "9876543210", message: "Call me" });
    expect(box()).toHaveValue("");
    expect(screen.getByRole("button", { name: T("contact.continue") })).toBeInTheDocument();
  });

  it("sends without a message (it is optional)", async () => {
    api.post.mockResolvedValue({});
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "9876543210" } });
    submit();
    submit();
    await waitFor(() => expect(api.post).toHaveBeenCalledWith("/api/public/support/contact", { phone: "9876543210", message: "" }));
  });

  it("shows 'Sending...' on a disabled button while waiting", async () => {
    let done;
    api.post.mockReturnValue(new Promise((r) => (done = r)));
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "9876543210" } });
    submit();
    submit();
    const btn = await screen.findByRole("button", { name: T("contact.sending") });
    expect(btn).toBeDisabled();
    await act(async () => done({}));
  });

  it("tells the visitor when sending fails and keeps what was typed", async () => {
    api.post.mockRejectedValue(new Error("x"));
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "9876543210" } });
    submit();
    submit();
    await waitFor(() => expect(window.alert).toHaveBeenCalledWith(T("contact.error")));
    expect(box()).toHaveValue("9876543210");
  });

  // FIXED (was a known issue): the only check is the length (10 or more characters), so letters such as "abcdefghij" are accepted.
  it("rejects a phone number that contains letters", () => {
    R(<WhatsAppQuery />);
    fireEvent.change(box(), { target: { value: "abcdefghij" } });
    submit();
    expect(window.alert).toHaveBeenCalledWith(T("contact.invalidPhone"));
  });
});

describe("Landing - Footer", () => {
  it("shows the logo, description and the three link groups from the language file", () => {
    R(<Footer />);
    expect(screen.getByAltText("Qshopn Logo")).toBeInTheDocument();
    expect(screen.getByText(T("footer.description"))).toBeInTheDocument();
    [T("footer.company"), T("footer.account"), T("footer.legal")].forEach((h) => expect(screen.getByText(h)).toBeInTheDocument());
    [...T("footer.companyLinks", { returnObjects: true }), ...T("footer.accountLinks", { returnObjects: true }), ...T("footer.legalLinks", { returnObjects: true })].forEach((l) =>
      expect(screen.getAllByText(l.name)[0].closest("a")).toHaveAttribute("href", l.href)
    );
  });

  it("links the legal pages to /terms, /privacy and /refund", () => {
    R(<Footer />);
    expect(screen.getByText("Terms and Conditions").closest("a")).toHaveAttribute("href", "/terms");
    expect(screen.getByText("Privacy Policy").closest("a")).toHaveAttribute("href", "/privacy");
    expect(screen.getByText("Refund Policy").closest("a")).toHaveAttribute("href", "/refund");
  });

  it("opens and closes the link list with the phone 'Explore Links' button", () => {
    R(<Footer />);
    const list = screen.getByText(T("footer.company")).closest("div.grid");
    expect(list.className).toContain("max-h-0");
    fireEvent.click(screen.getByRole("button", { name: T("footer.explore") }));
    expect(list.className).toContain("max-h-[500px]");
    fireEvent.click(screen.getByRole("button", { name: T("footer.explore") }));
    expect(list.className).toContain("max-h-0");
  });

  // OBSERVATION: 'Getting Started' and 'Blogs' point to '#', so they only scroll to the top.
  it("has two footer links that go nowhere ('#')", () => {
    R(<Footer />);
    expect(screen.getByText("Getting Started").closest("a")).toHaveAttribute("href", "#");
    expect(screen.getByText("Blogs").closest("a")).toHaveAttribute("href", "#");
  });

  // FIXED (was a known issue): the copyright line is fixed English; the language file has a translated 'footer.copyright' that is never used.
  it("shows the copyright line in Tamil when Tamil is chosen", async () => {
    await i18n.changeLanguage("ta");
    R(<Footer />);
    expect(screen.queryByText(/All Rights Reserved by/)).toBeNull();
  });
});

describe("Landing - whole page", () => {
  it("shows header, hero, how it works, why, pricing, contact and footer in that order", () => {
    R(<Launch />);
    const order = ["header", "#how-it-works", "#why-qshopn", "#pricing", "#contact", "footer"].map((s) => document.querySelector(s));
    order.forEach((el) => expect(el).not.toBeNull());
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1].compareDocumentPosition(order[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("every section link in the header has a matching section on the page", () => {
    R(<Launch />);
    ["how-it-works", "pricing", "why-qshopn", "contact"].forEach((id) => expect(document.getElementById(id)).not.toBeNull());
  });

  it("switches the whole page to Tamil", async () => {
    R(<Launch />);
    await act(async () => {
      await i18n.changeLanguage("ta");
    });
    expect(screen.getByText(T("hero.createShop", { lng: "ta" }))).toBeInTheDocument();
  });
});

/* ================================================================== */
/* MODULE 2 - Legal pages                                              */
/* ================================================================== */
describe("Legal pages", () => {
  const headings = () => [...document.querySelectorAll("h2")].map((h) => h.textContent);

  it("Terms & Conditions: title, nine numbered sections, contact and date", () => {
    render(<Terms />);
    expect(screen.getByRole("heading", { level: 1, name: "Terms & Conditions" })).toBeInTheDocument();
    expect(headings()).toHaveLength(9);
    expect(headings()[0]).toBe("1. Acceptance of Terms");
    expect(headings()[8]).toBe("9. Contact Us");
    expect(screen.getByText(/theadvue@qshopn.com/)).toBeInTheDocument();
    expect(screen.getByText("Last updated: February 2026")).toBeInTheDocument();
  });

  it("Privacy Policy: title, eight numbered sections, contact and date", () => {
    render(<Privacy />);
    expect(screen.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeInTheDocument();
    expect(headings()).toHaveLength(8);
    expect(headings()).toContain("5. Cookies");
    expect(headings()[7]).toBe("8. Contact Us");
    expect(screen.getByText(/theadvue@qshopn.com/)).toBeInTheDocument();
    expect(screen.getByText("Last updated: February 2026")).toBeInTheDocument();
  });

  it("Refund & Cancellation Policy: title, seven numbered sections, contact and date", () => {
    render(<Refund />);
    expect(screen.getByRole("heading", { level: 1, name: "Refund & Cancellation Policy" })).toBeInTheDocument();
    expect(headings()).toHaveLength(7);
    expect(headings()).toContain("4. Refund Process");
    expect(screen.getByText(/support@qshopn.com/)).toBeInTheDocument();
    expect(screen.getByText(/Last updated: February 2026/)).toBeInTheDocument();
  });

  // OBSERVATION: the Refund policy gives two different email addresses (support@ for refund requests, theadvue@ for contact).
  it("Refund policy uses two different email addresses", () => {
    render(<Refund />);
    const text = document.body.textContent;
    expect(text).toContain("support@qshopn.com");
    expect(text).toContain("theadvue@qshopn.com");
  });

  // FIXED (was a known issue): the legal pages have no header or link back to the home page, so a visitor who opens them from the footer
  // can only use the browser back button.
  it("gives a way back to the home page", () => {
    R(<Terms />);
    expect(document.querySelector('a[href="/"]')).not.toBeNull();
  });

  // FIXED (was a known issue): the legal pages are fixed English text and ignore the Tamil language choice.
  it("shows the Terms in Tamil when Tamil is chosen", async () => {
    await i18n.changeLanguage("ta");
    render(<Terms />);
    expect(screen.queryByText("Terms & Conditions")).toBeNull();
  });
});

