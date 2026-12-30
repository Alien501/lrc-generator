/// <reference types="vitest/config" />
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { BATCH_PAGE, FAQ, faqJsonLd, FEATURES, SITE_URL } from "./src/lib/seo";

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The page's words for readers without JavaScript, crawlers among them. */
const withoutJs = (html: string, body: string) =>
  html.replace('<div id="root"></div>', () => `<div id="root"></div>\n    <noscript>${body}</noscript>`);

/** Builds batch.html beside index.html, so /batch has its own title and description (see vercel.json). */
function staticPages(): Plugin {
  return {
    name: "static-pages",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const index = bundle["index.html"];
      if (index?.type !== "asset") throw new Error("static-pages: index.html is missing from the build");
      const html = String(index.source);

      index.source = withoutJs(
        html.replace(
          "</head>",
          () => `<script type="application/ld+json">${JSON.stringify(faqJsonLd)}</script>\n  </head>`,
        ),
        `<h1>LRC Generator</h1><p>Sync lyrics to any song, right in your browser. Needs JavaScript to run.</p>` +
          `<ul>${FEATURES.map((f) => `<li><h2>${escape(f.title)}</h2><p>${escape(f.text)}</p></li>`).join("")}</ul>` +
          FAQ.map((f) => `<h2>${escape(f.question)}</h2><p>${escape(f.answer)}</p>`).join("") +
          `<p><a href="/batch">Batch lyrics download</a></p>`,
      );

      const title = escape(BATCH_PAGE.title);
      const description = escape(BATCH_PAGE.description);
      const url = `${SITE_URL}batch`;
      this.emitFile({
        type: "asset",
        fileName: "batch.html",
        source: withoutJs(
          html
            .replace(/<title>[^<]*/, () => `<title>${title}`)
            .replace(/(<meta (?:property="og:|name="twitter:)title" content=")[^"]*/g, (_m, tag) => tag + title)
            .replace(
              /(<meta (?:name="|property="og:|name="twitter:)description" content=")[^"]*/g,
              (_m, tag) => tag + description,
            )
            .replace(/(<link rel="canonical" href=")[^"]*/, (_m, tag) => tag + url)
            .replace(/(<meta property="og:url" content=")[^"]*/, (_m, tag) => tag + url),
          `<h1>${escape(BATCH_PAGE.heading)}</h1><p>${description}</p><p><a href="/">LRC Generator</a></p>`,
        ),
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), staticPages()],
  test: {
    environment: "jsdom",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
