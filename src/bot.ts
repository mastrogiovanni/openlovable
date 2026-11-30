import { Bot } from "grammy";
import { nanoid } from "nanoid";
import type { SiteFileStore } from "./site-files.js";
import { SiteGenerator } from "./site-generator.js";
import { createSlug } from "./slug.js";
import type { Store } from "./store.js";
import type { SiteRecord } from "./types.js";
import { previewUrl, publicUrl } from "./urls.js";

type BotDeps = {
  token: string;
  publicBaseUrl: string;
  store: Store;
  files: SiteFileStore;
  generator: SiteGenerator;
};

export function startBot({ token, publicBaseUrl, store, files, generator }: BotDeps): void {
  const bot = new Bot(token);

  bot.command("start", async (ctx) => {
    await ctx.reply(helpText());
  });

  bot.command("help", async (ctx) => {
    await ctx.reply(helpText());
  });

  bot.command("new", async (ctx) => {
    const prompt = ctx.match.trim();
    if (!prompt) {
      await ctx.reply("Scrivimi cosa vuoi creare. Esempio: /new sito per una palestra boutique a Torino");
      return;
    }

    await ctx.reply("Creo la prima versione del sito. Ci metto un attimo.");
    const generated = await generator.create(prompt);
    const slug = createSlug(generated.title);
    const now = new Date().toISOString();

    const site: SiteRecord = {
      id: nanoid(),
      chatId: ctx.chat.id,
      slug,
      title: generated.title,
      prompt,
      status: "draft",
      createdAt: now,
      updatedAt: now
    };

    store.createSite(site);
    await files.write(slug, generated);

    await ctx.reply(
      [
        `Bozza creata: ${site.title}`,
        `Preview: ${previewUrl(publicBaseUrl, slug)}`,
        "Per modificarla: /edit aggiungi una sezione prezzi"
      ].join("\n")
    );
  });

  bot.command("edit", async (ctx) => {
    const instruction = ctx.match.trim();
    if (!instruction) {
      await ctx.reply("Dimmi cosa cambiare. Esempio: /edit rendi il tono più premium e aggiungi testimonianze");
      return;
    }

    const site = store.latestSiteForChat(ctx.chat.id);
    if (!site) {
      await ctx.reply("Non ho ancora un sito per questa chat. Parti con /new.");
      return;
    }

    await ctx.reply("Applico le modifiche alla bozza più recente.");
    const current = await files.read(site.slug);
    const generated = await generator.edit(current, instruction);
    await files.write(site.slug, generated);
    store.updateSite({
      id: site.id,
      title: generated.title,
      prompt: `${site.prompt}\n\nEdit: ${instruction}`,
      updatedAt: new Date().toISOString()
    });

    await ctx.reply(`Modifiche applicate.\nPreview: ${previewUrl(publicBaseUrl, site.slug)}`);
  });

  bot.command("preview", async (ctx) => {
    const site = store.latestSiteForChat(ctx.chat.id);
    if (!site) {
      await ctx.reply("Non c'è ancora nessuna bozza. Usa /new per crearne una.");
      return;
    }

    await ctx.reply(`Preview: ${previewUrl(publicBaseUrl, site.slug)}`);
  });

  bot.command("publish", async (ctx) => {
    const site = store.latestSiteForChat(ctx.chat.id);
    if (!site) {
      await ctx.reply("Non c'è ancora nessun sito da pubblicare. Usa /new per iniziare.");
      return;
    }

    store.publishSite(site.id);
    await ctx.reply(`Sito pubblicato:\n${publicUrl(publicBaseUrl, site.slug)}`);
  });

  bot.command("sites", async (ctx) => {
    const sites = store.sitesForChat(ctx.chat.id);
    if (sites.length === 0) {
      await ctx.reply("Non hai ancora siti in questa chat.");
      return;
    }

    await ctx.reply(
      sites
        .map((site) => {
          const url = site.status === "published" ? publicUrl(publicBaseUrl, site.slug) : previewUrl(publicBaseUrl, site.slug);
          return `${site.status === "published" ? "Pubblicato" : "Bozza"} · ${site.title}\n${url}`;
        })
        .join("\n\n")
    );
  });

  bot.on("message:text", async (ctx) => {
    await ctx.reply("Usa /new per creare un sito o /edit per modificare l'ultima bozza. /help mostra gli esempi.");
  });

  bot.catch((err) => {
    console.error("Telegram bot error", err);
  });

  bot.start({
    onStart: () => console.log("Telegram bot started")
  });
}

function helpText(): string {
  return [
    "Ciao, posso creare piccoli siti web da Telegram.",
    "",
    "Comandi:",
    "/new descrivi il sito da creare",
    "/edit descrivi la modifica da fare",
    "/preview mostra il link temporaneo",
    "/publish mette online il sito",
    "/sites elenca gli ultimi siti"
  ].join("\n");
}
