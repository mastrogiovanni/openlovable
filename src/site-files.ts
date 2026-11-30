import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { SiteFiles } from "./types.js";

export class SiteFileStore {
  constructor(private readonly root: string) {}

  async write(slug: string, files: SiteFiles): Promise<void> {
    const dir = this.dir(slug);
    await mkdir(dir, { recursive: true });
    await Promise.all([
      writeFile(join(dir, "index.html"), files.html, "utf8"),
      writeFile(join(dir, "styles.css"), files.css, "utf8"),
      writeFile(join(dir, "script.js"), files.js, "utf8")
    ]);
  }

  async read(slug: string): Promise<SiteFiles> {
    const dir = this.dir(slug);
    const [html, css, js] = await Promise.all([
      readFile(join(dir, "index.html"), "utf8"),
      readFile(join(dir, "styles.css"), "utf8"),
      readFile(join(dir, "script.js"), "utf8")
    ]);

    return { html, css, js };
  }

  dir(slug: string): string {
    return join(this.root, slug);
  }
}
