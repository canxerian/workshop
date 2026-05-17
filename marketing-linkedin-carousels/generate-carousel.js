#!/usr/bin/env node
// Usage: node generate-carousel.js "<url>"

// Load .env if present (ANTHROPIC_API_KEY)
try { require("dotenv").config(); } catch {}

const Anthropic = require("@anthropic-ai/sdk");
const puppeteer = require("puppeteer");
const cheerio = require("cheerio");
const fs = require("fs");
const path = require("path");

const CONFIG = {
  company: "ACME LTD",
  service: "Custom React Native Development",
  audience: "first-time founders",
  cta: "DM us to build your app →",
  website: "acmeltd.com",
  colors: {
    bg: "#FFFFFF",
    primary: "#00C781",
    dark: "#003D29",
    text: "#111111",
    muted: "#666666",
  },
  slideSize: 1080,
  outputDir: path.join(__dirname, "../outputs"),
};

async function fetchArticle(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; CarouselBot/1.0)" },
  });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  // Remove noise
  $("script, style, nav, footer, header, aside, .ad, .cookie").remove();

  // Try common article selectors first
  const selectors = ["article", "main", ".post-content", ".entry-content", "#content", "body"];
  for (const sel of selectors) {
    const text = $(sel).text().replace(/\s+/g, " ").trim();
    if (text.length > 300) return text.slice(0, 6000);
  }
  throw new Error("Could not extract meaningful content from the URL.");
}

async function generateSlides(articleText, url) {
  const client = new Anthropic();

  const prompt = `You are a LinkedIn content strategist specialising in B2B lead generation for tech agencies.

COMPANY: ${CONFIG.company} — ${CONFIG.service}
TARGET AUDIENCE: ${CONFIG.audience}
GOAL: Generate leads (get founders to DM or visit the website)
SOURCE ARTICLE: ${url}

ARTICLE CONTENT:
${articleText}

Create exactly 7 LinkedIn carousel slides. Return a valid JSON array only — no markdown, no commentary.

Each slide object must have:
- "slide": number (1–7)
- "type": one of "hook" | "problem" | "insight" | "cta"
- "headline": short, punchy (max 8 words) — ALL CAPS
- "body": 1–2 sentences max (25 words max), speaks directly to a first-time founder
- "label": optional small label text (e.g. "INSIGHT 1/4", "THE PROBLEM", "STEP 1")
- "accentStat": optional bold number or short stat to feature large (e.g. "73%", "#1 mistake")

Slide structure:
1. Hook — bold provocative statement that stops a founder mid-scroll
2. Problem — the core pain this article addresses
3. Insight 1 — key takeaway 1
4. Insight 2 — key takeaway 2
5. Insight 3 — key takeaway 3
6. Insight 4 — key takeaway 4
7. CTA — drive founders to contact ${CONFIG.company} for React Native development

Rules:
- Write for first-time founders who are non-technical
- Lead generation angle: plant doubt/curiosity, then offer ${CONFIG.company} as the solution on slide 7
- Never use corporate jargon
- Slide 7 headline must reference React Native or building an app`;

  const message = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1500,
    messages: [{ role: "user", content: prompt }],
  });

  const raw = message.content[0].text.trim();
  // Strip markdown code fences if present
  const json = raw.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
  return JSON.parse(json);
}

function slideHTML(slide, index, total) {
  const { colors } = CONFIG;
  const isHook = slide.type === "hook";
  const isCta = slide.type === "cta";

  const bgColor = isCta ? colors.dark : colors.bg;
  const headlineColor = isHook ? colors.primary : isCta ? colors.primary : colors.text;
  const bodyColor = isCta ? "#CCCCCC" : colors.muted;
  const labelColor = isCta ? colors.primary : colors.primary;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: ${CONFIG.slideSize}px;
    height: ${CONFIG.slideSize}px;
    background: ${bgColor};
    font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 72px;
    overflow: hidden;
  }

  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .company-name {
    font-size: 22px;
    font-weight: 800;
    letter-spacing: 3px;
    color: ${isCta ? colors.primary : colors.text};
    text-transform: uppercase;
  }

  .slide-counter {
    font-size: 20px;
    font-weight: 600;
    color: ${isCta ? "#666666" : "#BBBBBB"};
    letter-spacing: 1px;
  }

  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 32px;
  }

  .label {
    font-size: 18px;
    font-weight: 700;
    letter-spacing: 4px;
    color: ${labelColor};
    text-transform: uppercase;
  }

  .accent-stat {
    font-size: 120px;
    font-weight: 900;
    line-height: 1;
    color: ${colors.primary};
    letter-spacing: -4px;
  }

  .headline {
    font-size: ${isHook ? "88px" : "72px"};
    font-weight: 900;
    line-height: 1.05;
    color: ${headlineColor};
    letter-spacing: -2px;
    text-transform: uppercase;
  }

  .body {
    font-size: 28px;
    font-weight: 400;
    line-height: 1.5;
    color: ${bodyColor};
    max-width: 820px;
  }

  .cta-button {
    display: inline-block;
    background: ${colors.primary};
    color: ${colors.dark};
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 1px;
    padding: 20px 48px;
    border-radius: 4px;
    text-transform: uppercase;
    width: fit-content;
  }

  .bottom-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }

  .service-tag {
    font-size: 18px;
    font-weight: 600;
    color: ${isCta ? "#555555" : "#CCCCCC"};
    letter-spacing: 1px;
  }

  .green-bar {
    width: 64px;
    height: 6px;
    background: ${colors.primary};
    border-radius: 3px;
    margin-bottom: 8px;
  }
</style>
</head>
<body>
  <div class="top-bar">
    <span class="company-name">${CONFIG.company}</span>
    <span class="slide-counter">${index + 1} / ${total}</span>
  </div>

  <div class="content">
    ${slide.label ? `<div class="label">${slide.label}</div>` : ""}
    ${slide.accentStat ? `<div class="accent-stat">${slide.accentStat}</div>` : ""}
    <div class="headline">${slide.headline}</div>
    ${slide.body ? `<div class="body">${slide.body}</div>` : ""}
    ${isCta ? `<div class="cta-button">${CONFIG.cta}</div>` : ""}
  </div>

  <div class="bottom-bar">
    <div>
      <div class="green-bar"></div>
      <span class="service-tag">${CONFIG.service.toUpperCase()}</span>
    </div>
  </div>
</body>
</html>`;
}

async function renderPDF(slides, outputPath) {
  const browser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const page = await browser.newPage();
  await page.setViewport({ width: CONFIG.slideSize, height: CONFIG.slideSize, deviceScaleFactor: 1 });

  const pdfPages = [];

  for (let i = 0; i < slides.length; i++) {
    const html = slideHTML(slides[i], i, slides.length);
    await page.setContent(html, { waitUntil: "networkidle0" });
    const screenshot = await page.screenshot({ type: "png", fullPage: false });
    pdfPages.push(screenshot);
  }

  await browser.close();

  // Build a simple multi-page PDF using raw PDF structure with images
  // We'll use puppeteer to render a multi-slide HTML page instead
  const combinedBrowser = await puppeteer.launch({ args: ["--no-sandbox"] });
  const pdfPage = await combinedBrowser.newPage();

  const allSlidesHTML = `<!DOCTYPE html>
<html>
<head>
<style>
  * { margin: 0; padding: 0; }
  body { background: #888; }
  .slide-wrapper {
    width: ${CONFIG.slideSize}px;
    height: ${CONFIG.slideSize}px;
    page-break-after: always;
    overflow: hidden;
  }
  @page { size: ${CONFIG.slideSize}px ${CONFIG.slideSize}px; margin: 0; }
  @media print { body { background: white; } }
</style>
</head>
<body>
${slides.map((slide, i) => `<div class="slide-wrapper">${slideHTML(slide, i, slides.length).replace(/<!DOCTYPE html>[\s\S]*?<body>/, "").replace(/<\/body>[\s\S]*?<\/html>/, "")}</div>`).join("\n")}
</body>
</html>`;

  await pdfPage.setViewport({ width: CONFIG.slideSize, height: CONFIG.slideSize });
  await pdfPage.setContent(allSlidesHTML, { waitUntil: "networkidle0" });
  await pdfPage.pdf({
    path: outputPath,
    width: `${CONFIG.slideSize}px`,
    height: `${CONFIG.slideSize}px`,
    printBackground: true,
  });

  await combinedBrowser.close();
}

async function main() {
  const url = process.argv[2];
  if (!url) {
    console.error("Usage: node generate-carousel.js <url>");
    process.exit(1);
  }

  console.log(`\n🔍 Fetching article from ${url}...`);
  const articleText = await fetchArticle(url);
  console.log(`✅ Extracted ${articleText.length} characters of content`);

  console.log("\n✍️  Generating slide copy with Claude...");
  const slides = await generateSlides(articleText, url);
  console.log(`✅ Generated ${slides.length} slides`);

  slides.forEach((s, i) => {
    console.log(`   Slide ${i + 1} [${s.type.toUpperCase()}]: ${s.headline}`);
  });

  if (!fs.existsSync(CONFIG.outputDir)) {
    fs.mkdirSync(CONFIG.outputDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const outputPath = path.join(CONFIG.outputDir, `carousel-${timestamp}.pdf`);

  console.log("\n🎨 Rendering PDF...");
  await renderPDF(slides, outputPath);

  console.log(`\n✅ Carousel saved to: ${outputPath}\n`);
}

main().catch((err) => {
  console.error("Error:", err.message);
  process.exit(1);
});
