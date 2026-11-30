export function previewUrl(baseUrl: string, slug: string): string {
  return `${baseUrl.replace(/\/$/, "")}/preview/${slug}`;
}

export function publicUrl(baseUrl: string, slug: string): string {
  return `${baseUrl.replace(/\/$/, "")}/site/${slug}`;
}
