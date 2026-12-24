import path from "node:path";
import Image from "@11ty/eleventy-img";

// The site is served from the root of www.adammade.com. For a copy under a sub-folder
// (like the old github.io/adammade/ preview), build with ELEVENTY_PATH_PREFIX=/adammade/.
const pathPrefix = process.env.ELEVENTY_PATH_PREFIX || "/";

// Raster images (jpg/png) go through eleventy-img: 800, 1600 and the full source width
// (WebP plus the original format), at a high quality so full-width heroes stay crisp.
// GIFs, SVGs and the 3D WebP renders are copied as they are (animated GIFs must stay GIFs).
const RASTER = /\.(jpe?g|png)$/i;
const IMG_OPTS = {
  widths: [800, 1600, "auto"],  // "auto" = the source's own width, so a 1720px export isn't shrunk to 1600 and stretched back up
  formats: ["webp", "auto"],
  sharpWebpOptions: { quality: 90 },
  sharpJpegOptions: { quality: 88, mozjpeg: true },
  outputDir: "_site/assets/img/",
  urlPath: path.posix.join(pathPrefix, "assets/img/"),
  filenameFormat(id, src, width, format) {
    // The short id is a hash of the file's contents, so two files with the same name in
    // different folders (covers/skuid.jpg, experience/skuid.jpg) never overwrite each other,
    // and a replaced image gets a new URL instead of a stale cached copy.
    const name = path.basename(src, path.extname(src));
    return `${name}-${id.slice(0, 6)}-${width}w.${format}`;
  },
};

const escapeAttr = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export default function (eleventyConfig) {
  eleventyConfig.setServerOptions({ domDiff: false });

  for (const dir of ["fonts", "css", "js"]) {
    eleventyConfig.addPassthroughCopy(`src/assets/${dir}`);
  }
  // Non-raster images are served as they are.
  eleventyConfig.addPassthroughCopy("src/assets/images/**/*.{gif,svg,webp}");
  eleventyConfig.addPassthroughCopy("src/assets/images/3d/wave.png");
  eleventyConfig.addWatchTarget("src/assets/");

  // {% img "/assets/images/x.jpg", "Alt text", { cls: "par", sizes: "100vw", eager: true, attrs: 'style="…"' } %}
  eleventyConfig.addShortcode("img", function (src, alt, opts = {}) {
    const cls = opts.cls ? ` class="${opts.cls}"` : "";
    const extra = opts.attrs ? ` ${opts.attrs}` : "";
    const loading = opts.eager ? ` fetchpriority="high"` : ` loading="lazy" decoding="async"`;
    const altAttr = ` alt="${escapeAttr(alt)}"`;
    if (!RASTER.test(src)) {
      const u = path.posix.join(pathPrefix, src);
      return `<img src="${u}"${altAttr}${cls}${loading}${extra}>`;
    }
    const file = path.join("src", src);
    Image(file, IMG_OPTS); // generates files in the background
    const meta = Image.statsSync(file, IMG_OPTS);
    const fallbackFormat = Object.keys(meta).find((f) => f !== "webp");
    const fallback = meta[fallbackFormat];
    const big = fallback[fallback.length - 1];
    const sizes = opts.sizes || "100vw";
    const srcset = (list) => list.map((m) => m.srcset).join(", ");
    return `<picture><source type="image/webp" srcset="${srcset(meta.webp)}" sizes="${sizes}"><img src="${big.url}" srcset="${srcset(fallback)}" sizes="${sizes}" width="${big.width}" height="${big.height}"${altAttr}${cls}${loading}${extra}></picture>`;
  });

  // Splits text into word spans for the data-reveal animation. "\n" becomes a <br>.
  eleventyConfig.addFilter("words", function (text) {
    let i = 0;
    return String(text)
      .split("\n")
      .map((line) =>
        line
          .trim()
          .split(/\s+/)
          .map((w) => `<span class="w" style="--i:${i++}">${escapeAttr(w)}</span>`)
          .join(" ")
      )
      .join("<br>");
  });

  eleventyConfig.addFilter("featured", (arr) => arr.filter((p) => p.featured).sort((a, b) => a.featured - b.featured));
  // The project before (-1) or after (1) this one in a list, wrapping round at the ends.
  eleventyConfig.addFilter("neighbour", (arr, p, by) => arr[(arr.findIndex((x) => x.slug === p.slug) + by + arr.length) % arr.length]);
  eleventyConfig.addFilter("pillBg", (ink) => (ink === "#02161E" ? "rgba(255,255,255,.24)" : "rgba(253,249,231,.14)"));
  eleventyConfig.addFilter("pad2", (n) => String(n).padStart(2, "0"));
  eleventyConfig.addGlobalData("year", () => new Date().getFullYear());

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md"],
    htmlTemplateEngine: "njk",
    pathPrefix,
  };
}
