import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * Module 47 - checks that can be done by reading the project files:
 * page head/SEO, icons and assets, security patterns, accessibility patterns and build setup.
 * Things that need a real screen or network (layout on phones, browsers, speed) are manual cases in the workbook.
 */
const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const exists = (p) => fs.existsSync(path.join(root, p));
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const sources = walk("src").filter((f) => /\.jsx?$/.test(f) && !/\.test\./.test(f));
const html = read("index.html");

describe("Page head (index.html)", () => {
  it("is set to English, UTF-8 and mobile-friendly", () => {
    expect(html).toMatch(/<html lang="en">/);
    expect(html).toMatch(/<meta charset="UTF-8"/i);
    expect(html).toMatch(/name="viewport" content="width=device-width, initial-scale=1.0"/);
  });
  it("has a title, description, canonical address and theme colour", () => {
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toMatch(/name="description"/);
    expect(html).toMatch(/rel="canonical" href="https:\/\/qshopn\.com"/);
    expect(html).toMatch(/name="theme-color"/);
  });
  it("has social sharing tags (Open Graph and Twitter)", () => {
    ["og:title", "og:description", "og:type", "og:url", "og:image"].forEach((t) => expect(html).toContain(`property="${t}"`));
    ["twitter:card", "twitter:title", "twitter:description", "twitter:image"].forEach((t) => expect(html).toContain(`name="${t}"`));
  });
  it("starts the app from /src/main.jsx in a #root element", () => {
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('src="/src/main.jsx"');
  });

  // FIXED (was a known issue): the structured data (JSON-LD) block had a comma after the last item.
  it("has valid structured data (JSON-LD)", () => {
    const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    expect(() => JSON.parse(m[1])).not.toThrow();
  });

  // FIXED (was a known issue): index.html pointed to icon files that were not in the public folder.
  it("every linked icon exists", () => {
    const links = [...html.matchAll(/<link[^>]+href="(\/[^"]+)"/g)].map((m) => m[1]);
    expect(links.filter((h) => !exists(`public${h}`))).toEqual([]);
  });

  // OBSERVATION: the page title says "AdvueQshopN | E-commerce Solutions & Online Store Platform" but the product is called Qshopn.
  it("uses the company name AdvueQshopN in the title", () => {
    expect(html).toContain("AdvueQshopN");
  });
});

describe("Search engine files and hosting", () => {
  const robots = read("robots.txt");
  it("robots.txt keeps the admin, dashboard and API areas out of search", () => {
    expect(robots).toMatch(/Disallow: \/admin\//);
    expect(robots).toMatch(/Disallow: \/dashboard\//);
    expect(robots).toMatch(/Disallow: \/api\//);
    expect(robots).toMatch(/User-agent: \*\s+Allow: \//);
  });
  // FIXED (was a known issue): robots.txt announced a sitemap.xml that did not exist.
  it("announces a sitemap address", () => {
    expect(robots).toContain("Sitemap: https://www.qshopn.com/sitemap.xml");
  });
  it("has the sitemap file it announces", () => {
    expect(exists("public/sitemap.xml")).toBe(true);
  });
  it("sends every address to index.html on Vercel (single page app)", () => {
    const v = JSON.parse(read("vercel.json"));
    expect(v.rewrites).toEqual([{ source: "/(.*)", destination: "/index.html" }]);
  });
  it("has dev, build, test and lint commands", () => {
    const p = JSON.parse(read("package.json"));
    ["dev", "build", "test", "lint", "preview"].forEach((s) => expect(p.scripts[s]).toBeTruthy());
  });
  it("Tailwind scans the source files", () => {
    expect(read("tailwind.config.js")).toMatch(/\.\/src\/\*\*\/\*\.\{[^}]*jsx/);
  });
});

describe("Pictures used by the code exist", () => {
  const files = sources.filter((f) => !f.endsWith("ContactSection.jsx")); // its logo list is not used
  const missing = new Set();
  for (const f of files) {
    read(f)
      .split("\n")
      .forEach((line) => {
        if (line.trim().startsWith("//")) return;
        const code = line.replace(/\/\/.*$/, "");
        for (const m of code.matchAll(/["'`](\/(?:launch|features|on-boarding|logos|images|icons?)\/[^"'`$]+?\.(?:png|jpe?g|svg|webp|gif)|\/[A-Za-z0-9_-]+\.(?:png|jpe?g|svg|webp))["'`]/g)) {
          if (!exists(`public${m[1]}`)) missing.add(m[1]);
        }
      });
  }

  // FIXED (was a known issue): eight pictures named in the code were missing (Support help pictures, login preview, fallback shop logo).
  it("every picture named in the code exists", () => {
    expect([...missing]).toEqual([]);
  });
});

describe("Security patterns in the source", () => {
  const text = (f) => read(f);
  it("never sets raw HTML (no dangerouslySetInnerHTML, eval or new Function)", () => {
    expect(sources.filter((f) => /dangerouslySetInnerHTML|\beval\(|new Function\(/.test(text(f)))).toEqual([]);
  });
  it("never stores a login token in local storage", () => {
    expect(sources.filter((f) => /setItem\(\s*["']token["']/.test(text(f)))).toEqual([]);
  });
  it("has no private keys or live payment keys in the source", () => {
    expect(sources.filter((f) => /(sk_live|rzp_live|-----BEGIN|AIza[0-9A-Za-z_-]{20,})/.test(text(f)))).toEqual([]);
  });
  it("sends login through cookies (credentials) and not through a header the code builds", () => {
    expect(text("src/lib/axios.js")).toMatch(/withCredentials:\s*true/);
  });

  // OBSERVATION: InfoPage still reads a "token" from local storage and sends it as a Bearer header. The app does not save a token any more,
  // so this sends "Bearer null". The cookie does the real sign-in.
  it("InfoPage still reads a token that is never saved", () => {
    expect(sources.filter((f) => /getItem\(\s*["']token["']/.test(text(f))).map((f) => path.basename(f))).toEqual(["InfoPage.jsx"]);
  });

  // FIXED (was a known issue): QrCard and ShopDetails opened new tabs without rel="noopener noreferrer".
  it("every link that opens a new tab has rel=\"noopener noreferrer\"", () => {
    const bad = sources.filter((f) => [...text(f).matchAll(/<a\b[^>]*target=["']_blank["'][^>]*>/gs)].some((m) => !/rel=/.test(m[0])));
    expect(bad).toEqual([]);
  });

  // FIXED (was a known issue): the server address was typed into the code. It now comes from VITE_API_URL, with the live server as the default.
  it("keeps the live server as the default address", () => {
    expect(text("src/lib/axios.js")).toMatch(/"https:\/\/backup-qshopn-render\.onrender\.com"/);
  });
  it("reads the server address from an environment setting", () => {
    expect(text("src/lib/axios.js")).toMatch(/import\.meta\.env/);
  });
});

describe("Accessibility patterns in the source", () => {
  // FIXED (was a known issue): seven <img> tags had no alt text.
  const noAlt = [];
  for (const f of sources) {
    for (const m of read(f).matchAll(/<img\b[^>]*?(\/>|>)/gs)) {
      if (!/\balt\s*=/.test(m[0])) noAlt.push(path.basename(f));
    }
  }
  it("every picture has alt text", () => {
    expect(noAlt).toEqual([]);
  });
  it("the page language is English while the app can switch to Tamil (language attribute is not updated)", () => {
    expect(html).toMatch(/<html lang="en">/);
    expect(sources.some((f) => /documentElement\.lang|setAttribute\(["']lang["']/.test(read(f)))).toBe(false);
  });
});

describe("Source hygiene", () => {
  it("has almost no leftover console.log lines", () => {
    const withLogs = sources.filter((f) => /console\.log\(/.test(read(f)));
    expect(withLogs.length).toBeLessThanOrEqual(2);
  });
  it("every page and component file is a .jsx or .js file that a test can import (no empty files)", () => {
    expect(sources.filter((f) => read(f).trim().length === 0)).toEqual([]);
  });
});
