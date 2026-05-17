# Skill: LinkedIn Carousel Generator

Generate a 7-slide LinkedIn carousel PDF from a URL or article for ACME LTD.

## Usage

When the user provides a URL or article link, run:

```bash
cd marketing-linkedin-carousels
node generate-carousel.js "<url>"
```

The PDF will be saved to `../outputs/carousel-<timestamp>.pdf`.

## What it does

1. Fetches and parses the article at the given URL
2. Uses Claude to generate 7 slides of copy optimised for lead generation:
   - **Slide 1 — Hook**: Bold, scroll-stopping headline that speaks to a first-time founder's pain
   - **Slide 2 — Problem**: The core struggle the article addresses
   - **Slides 3–6 — Insights**: Four punchy takeaways (one per slide, numbered)
   - **Slide 7 — CTA**: Drive founders to contact ACME LTD for React Native development
3. Renders each slide as styled HTML (1080×1080px, bold & minimal, Founders Green palette)
4. Exports all slides as pages in a single PDF

## Brand

| Token | Value |
|---|---|
| Company | ACME LTD |
| Service | Custom React Native Development |
| Audience | First-time founders |
| Background | `#FFFFFF` |
| Primary | `#00C781` (Founders Green) |
| Dark accent | `#003D29` |
| Text | `#111111` |

## Dependencies

- `@anthropic-ai/sdk` — slide copy generation
- `puppeteer` — HTML → PDF rendering
- `node-fetch` — article fetching (Node < 18)
- `cheerio` — HTML content extraction

## Hints

- If the URL is paywalled or returns little content, paste the article text directly and the script will use it as-is.
- To change slide count or brand colours, edit the `CONFIG` object at the top of `generate-carousel.js`.
