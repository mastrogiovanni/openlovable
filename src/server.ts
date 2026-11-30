import express from "express";
import type { Store } from "./store.js";
import type { SiteFileStore } from "./site-files.js";

type ServerDeps = {
  store: Store;
  files: SiteFileStore;
  port: number;
};

export function startServer({ store, files, port }: ServerDeps): void {
  const app = express();

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  app.use("/assets/:slug", (req, res, next) => {
    const slug = String(req.params.slug);
    const site = store.siteBySlug(slug);
    if (!site) {
      res.status(404).send("Site not found");
      return;
    }

    express.static(files.dir(site.slug))(req, res, next);
  });

  app.get(["/preview/:slug", "/site/:slug"], async (req, res) => {
    const slug = String(req.params.slug);
    const site = store.siteBySlug(slug);
    if (!site) {
      res.status(404).send("Site not found");
      return;
    }

    if (req.path.startsWith("/site/") && site.status !== "published") {
      res.status(404).send("Site is not published yet");
      return;
    }

    const siteFiles = await files.read(site.slug);
    res
      .type("html")
      .send(
        siteFiles.html
          .replaceAll('href="./styles.css"', `href="/assets/${site.slug}/styles.css"`)
          .replaceAll('src="./script.js"', `src="/assets/${site.slug}/script.js"`)
      );
  });

  app.listen(port, () => {
    console.log(`HTTP server listening on :${port}`);
  });
}
