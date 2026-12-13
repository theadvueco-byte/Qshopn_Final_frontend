import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import fs from "node:fs";
import path from "node:path";
import i18n from "@/i18n";
import en from "@/i18n/locales/en.json";
import ta from "@/i18n/locales/ta.json";
import useDashboardHeaderT from "@/components/TranslateOwner/useDashboardHeaderT";
import useOwnerDashboardSupportT from "@/components/TranslateOwner/useOwnerDashboardSupportT";
import useOwnerDashboardT from "@/components/TranslateOwner/useOwnerDashboardT";
import useOwnerEarningsT from "@/components/TranslateOwner/useOwnerEarningsT";
import useOwnerInventoryT from "@/components/TranslateOwner/useOwnerInventoryT";
import useOwnerOrdersT from "@/components/TranslateOwner/useOwnerOrdersT";
import useOwnerSettingsT from "@/components/TranslateOwner/useOwnerSettingsT";
import useOwnerSubscriptionT from "@/components/TranslateOwner/useOwnerSubscriptionT";

const flat = (o, p = "", out = {}) => {
  for (const [k, v] of Object.entries(o)) {
    const key = p ? `${p}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) flat(v, key, out);
    else out[key] = v;
  }
  return out;
};
const fe = flat(en);
const ft = flat(ta);

beforeEach(async () => {
  localStorage.clear();
  await i18n.changeLanguage("en");
});

/* ================================================================== */
/* MODULE 3 - Language switching (English and Tamil)                   */
/* ================================================================== */
describe("i18n - setup", () => {
  it("starts in English when no language was saved", () => {
    expect(i18n.language).toBe("en");
  });

  it("starts in the saved language (Tamil) when the owner chose it before", async () => {
    vi.resetModules();
    localStorage.setItem("lang", "ta");
    const fresh = (await import("@/i18n")).default;
    expect(fresh.language).toBe("ta");
    expect(fresh.t("nav.pricing")).toBe(ta.nav.pricing);
    await fresh.changeLanguage("en");
  });

  it("switches between English and Tamil", async () => {
    expect(i18n.t("nav.pricing")).toBe(en.nav.pricing);
    await i18n.changeLanguage("ta");
    expect(i18n.t("nav.pricing")).toBe(ta.nav.pricing);
    expect(ta.nav.pricing).not.toBe(en.nav.pricing);
    await i18n.changeLanguage("en");
    expect(i18n.t("nav.pricing")).toBe(en.nav.pricing);
  });

  it("falls back to English for a key that has no Tamil text", async () => {
    // a text that exists only in English (added for this test)
    i18n.addResource("en", "translation", "testOnly.englishOnly", "English only text");
    await i18n.changeLanguage("ta");
    expect(i18n.t("testOnly.englishOnly")).toBe("English only text");
  });

  it("shows the key itself for a key that exists nowhere", () => {
    expect(i18n.t("nothing.here")).toBe("nothing.here");
  });

  it("does not escape special characters (₹, &, →)", () => {
    expect(i18n.t("onboarding.info.continue")).toContain("→");
    expect(i18n.t("onboardingModel.accept")).toContain("&");
  });

  it("fills values into texts (interpolation)", () => {
    expect(i18n.t("ownerSettings.settingsTitle", { tab: "Shop" })).toContain("Shop");
  });

  it("returns lists and objects for the landing FAQ, tour slides and terms", () => {
    expect(i18n.t("faq.questions", { returnObjects: true })).toHaveLength(4);
    expect(i18n.t("onboardingSlides", { returnObjects: true })).toHaveLength(5);
    expect(Object.keys(i18n.t("onboardingTerms.sections", { returnObjects: true }))).toHaveLength(14);
  });
});

describe("i18n - English and Tamil files", () => {
  it("both files are valid and have a similar size", () => {
    expect(Object.keys(fe).length).toBeGreaterThan(600);
    expect(Math.abs(Object.keys(fe).length - Object.keys(ft).length)).toBeLessThan(15);
  });

  it("lists (FAQ, slides, policy points) have the same length in both languages", () => {
    const bad = Object.keys(fe).filter((k) => Array.isArray(fe[k]) && Array.isArray(ft[k]) && fe[k].length !== ft[k].length);
    expect(bad).toEqual([]);
  });

  it("no English text is empty", () => {
    expect(Object.keys(fe).filter((k) => fe[k] === "")).toEqual([]);
  });

  it("the Tamil file has the same top-level sections as the English one", () => {
    expect(Object.keys(ta).sort()).toEqual(Object.keys(en).sort());
  });

  // FIXED (was a known issue): eleven English texts had no Tamil text; they are translated now.
  it("every English text has a Tamil translation", () => {
    expect(Object.keys(fe).filter((k) => !(k in ft))).toEqual([]);
  });

  // OBSERVATION: five Tamil texts have no English partner (hero.learnHow and four onboarding.address address-line texts).
  // They look like leftovers from a removed design and are not used.
  it("records Tamil texts that the English file does not have", () => {
    expect(Object.keys(ft).filter((k) => !(k in fe)).sort()).toEqual(
      ["hero.learnHow", "onboarding.address.addressLine1", "onboarding.address.addressLine1Placeholder", "onboarding.address.addressLine2", "onboarding.address.addressLine2Placeholder"].sort()
    );
  });

  // FIXED (was a known issue): the Tamil text for hero.titleLine2 is empty, so the second line of the landing page title is blank in Tamil.
  it("every Tamil text is filled in (hero second title line is empty)", () => {
    expect(Object.keys(ft).filter((k) => ft[k] === "")).toEqual([]);
  });
  it("shows the second title line on the landing page in Tamil", async () => {
    await i18n.changeLanguage("ta");
    expect(i18n.t("hero.titleLine2")).not.toBe("");
  });
});

describe("i18n - texts used in the code exist", () => {
  const root = path.join(process.cwd(), "src");
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const files = walk(root).filter((f) => /\.jsx?$/.test(f) && !/\.test\./.test(f) && !f.includes(`${path.sep}i18n${path.sep}`));
  const keys = new Map();
  for (const f of files) {
    const text = fs.readFileSync(f, "utf8");
    for (const m of text.matchAll(/\bt\(\s*["']([A-Za-z0-9_.]+)["']/g)) {
      if (m[1].endsWith(".")) continue; // built from a variable
      if (!keys.has(m[1])) keys.set(m[1], new Set());
      keys.get(m[1]).add(path.basename(f));
    }
  }
  const exists = (k) => Object.keys(fe).some((x) => x === k || x.startsWith(`${k}.`));
  const missing = [...keys.keys()].filter((k) => !exists(k)).sort();

  it("scans a large number of texts", () => {
    expect(keys.size).toBeGreaterThan(400);
  });

  // FIXED (was a known issue): twelve texts used in the code were missing from both language files (raw keys on screen).
  it("every text used in the code exists in the language files", () => {
    expect(missing).toEqual([]);
  });
});

describe("Owner dashboard translation helpers", () => {
  const hooks = {
    useDashboardHeaderT,
    useOwnerDashboardSupportT,
    useOwnerDashboardT,
    useOwnerEarningsT,
    useOwnerInventoryT,
    useOwnerOrdersT,
    useOwnerSettingsT,
    useOwnerSubscriptionT,
  };
  const rawKeys = (obj) =>
    Object.entries(obj)
      .filter(([, v]) => typeof v === "string" && new RegExp(`^(${[...Object.keys(en), "shopSettings"].join("|")})\\.[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$`).test(v))
      .map(([k, v]) => v);

  it.each(Object.keys(hooks))("%s returns text for every item (English)", (name) => {
    const { result } = renderHook(() => hooks[name]());
    expect(Object.keys(result.current).length).toBeGreaterThan(5);
    expect(rawKeys(result.current)).toEqual([]);
  });

  // FIXED (was a known issue): the settings messages showed raw keys such as "shopSettings.businessUpdateSuccess"
  it("the settings helper gives real messages for saving and activating the shop", () => {
    const { result } = renderHook(() => useOwnerSettingsT());
    expect(result.current.businessUpdateSuccess).toBe("Business info updated successfully");
    expect(result.current.shopActivated).toBe("Shop activated successfully");
  });

  it.each(Object.keys(hooks))("%s returns Tamil text after switching language", async (name) => {
    await i18n.changeLanguage("ta");
    const { result } = renderHook(() => hooks[name]());
    const strings = Object.values(result.current).filter((v) => typeof v === "string");
    expect(strings.filter((s) => /[஀-௿]/.test(s)).length).toBeGreaterThan(3);
  });

  it("the settings helper fills the tab name into its title and description", () => {
    const { result } = renderHook(() => useOwnerSettingsT());
    expect(result.current.settingsTitle("Branding")).toContain("Branding");
    expect(result.current.settingsDesc("Branding")).toContain("Branding");
  });

  it("the settings helper returns lists for policy points", () => {
    const { result } = renderHook(() => useOwnerSettingsT());
    ["privacyPoints", "termsPoints", "refundPoints", "shippingPoints", "paymentPoints", "userPoints"].forEach((k) => {
      expect(Array.isArray(result.current[k])).toBe(true);
      expect(result.current[k].length).toBeGreaterThan(0);
    });
  });
});


