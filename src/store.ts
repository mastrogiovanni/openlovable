import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { SiteRecord, SiteStatus } from "./types.js";

type StoreData = {
  sites: SiteRecord[];
};

export class Store {
  private data: StoreData;

  constructor(private readonly databasePath: string) {
    mkdirSync(dirname(databasePath), { recursive: true });
    this.data = this.load();
  }

  createSite(site: SiteRecord): void {
    if (this.data.sites.some((existing) => existing.slug === site.slug)) {
      throw new Error(`Site slug already exists: ${site.slug}`);
    }

    this.data.sites.push(site);
    this.save();
  }

  updateSite(site: Pick<SiteRecord, "id" | "title" | "prompt" | "updatedAt">): void {
    const existing = this.data.sites.find((candidate) => candidate.id === site.id);
    if (!existing) {
      return;
    }

    existing.title = site.title;
    existing.prompt = site.prompt;
    existing.updatedAt = site.updatedAt;
    this.save();
  }

  publishSite(id: string): void {
    this.setStatus(id, "published");
  }

  setStatus(id: string, status: SiteStatus): void {
    const site = this.data.sites.find((candidate) => candidate.id === id);
    if (!site) {
      return;
    }

    site.status = status;
    site.updatedAt = new Date().toISOString();
    this.save();
  }

  latestSiteForChat(chatId: number): SiteRecord | undefined {
    return this.sitesForChat(chatId)[0];
  }

  sitesForChat(chatId: number): SiteRecord[] {
    return this.data.sites
      .filter((site) => site.chatId === chatId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, 10);
  }

  siteBySlug(slug: string): SiteRecord | undefined {
    return this.data.sites.find((site) => site.slug === slug);
  }

  private load(): StoreData {
    if (!existsSync(this.databasePath)) {
      return { sites: [] };
    }

    const content = readFileSync(this.databasePath, "utf8");
    return JSON.parse(content) as StoreData;
  }

  private save(): void {
    writeFileSync(this.databasePath, JSON.stringify(this.data, null, 2), "utf8");
  }
}
