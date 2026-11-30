export type SiteStatus = "draft" | "published";

export type SiteRecord = {
  id: string;
  chatId: number;
  slug: string;
  title: string;
  prompt: string;
  status: SiteStatus;
  createdAt: string;
  updatedAt: string;
};

export type SiteFiles = {
  html: string;
  css: string;
  js: string;
};

export type GeneratedSite = SiteFiles & {
  title: string;
};
