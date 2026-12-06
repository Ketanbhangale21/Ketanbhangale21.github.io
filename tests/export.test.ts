import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { load, type CheerioAPI } from "cheerio";
import { beforeAll, describe, expect, it } from "vitest";
import { caseStudies, earlierWork, experience } from "@/content/site";
import { themeInitScript } from "@/lib/theme";
import { FORBIDDEN, hasPhone } from "./patterns";

const OUT = join(process.cwd(), "out");
const pages = new Map<string, CheerioAPI>();

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "_next" ? [] : htmlFiles(p);
    return name.endsWith(".html") ? [p] : [];
  });
}

function resolves(url: string): boolean {
  const path = decodeURI(url.split(/[?#]/)[0]);
  const target = join(OUT, path);
  if (existsSync(target) && statSync(target).isFile()) return true;
  return existsSync(join(target, "index.html"));
}

beforeAll(() => {
  execSync("npm run build", { stdio: "pipe", timeout: 180_000 });
  for (const file of htmlFiles(OUT)) pages.set(file.slice(OUT.length), load(readFileSync(file, "utf8")));
}, 180_000);

describe("static export", () => {
  it("exports home and one page per case study", () => {
    expect(pages.has("/index.html")).toBe(true);
    for (const c of caseStudies) expect(pages.has(`/work/${c.slug}/index.html`), c.slug).toBe(true);
  });

  it("every internal href and src resolves to a file in out/", () => {
    const broken: string[] = [];
    for (const [page, $] of pages) {
      $("[href], [src]").each((_, el) => {
        const url = $(el).attr("href") ?? $(el).attr("src") ?? "";
        if (url.startsWith("/") && !url.startsWith("//") && url.split("#")[0] && !resolves(url)) broken.push(`${page} → ${url}`);
      });
    }
    expect(broken).toEqual([]);
  });

  it("home shows all three case studies, the full timeline and the earlier-work row", () => {
    const $ = pages.get("/index.html")!;
    for (const id of ["work", "experience", "earlier", "contact"]) expect($(`#${id}`).length, id).toBe(1);
    const work = $("#work").text();
    for (const c of caseStudies) {
      expect(work).toContain(c.title);
      expect($(`#work a[href="/work/${c.slug}/"]`).length, c.slug).toBeGreaterThan(0);
    }
    const timeline = $("#experience").text();
    for (const r of experience) expect(timeline).toContain(r.org);
    const earlier = $("#earlier").text();
    for (const e of earlierWork) expect(earlier).toContain(e.title);
    expect($('#contact a[href="/Ketan_Bhangale_CV.pdf"]').length).toBe(1);
  });

  it("no forbidden wording or phone number in any exported page", () => {
    for (const [page, $] of pages) {
      const text = $("body").text();
      expect(text, page).not.toMatch(FORBIDDEN);
      // Full HTML has long internal digit runs, so check visible text plus every link target (catches tel: links).
      const hrefs = $("[href]").map((_, el) => $(el).attr("href")).get().join(" ");
      expect(hasPhone(`${text} ${hrefs}`), page).toBe(false);
    }
  });

  it("theme init script is an inline, blocking script in <head>", () => {
    // React hoists stylesheets above it, so "first child" is impossible; what prevents a flash is that it runs before <body> is parsed.
    for (const [page, $] of pages) {
      const s = $("head > script").filter((_, el) => $(el).html() === themeInitScript);
      expect(s.length, page).toBe(1);
      expect(s.attr("src") ?? s.attr("async") ?? s.attr("defer"), page).toBeUndefined();
      expect($("body script").filter((_, el) => $(el).html() === themeInitScript).length, page).toBe(0);
    }
  });

  it("every page has exactly one h1 and a <title>", () => {
    for (const [page, $] of pages) {
      expect($("h1").length, page).toBe(1);
      expect($("title").text().trim(), page).not.toBe("");
    }
  });
});
