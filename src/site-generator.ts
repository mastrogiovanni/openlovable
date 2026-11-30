import OpenAI from "openai";
import type { GeneratedSite, SiteFiles } from "./types.js";

type GeneratorConfig = {
  apiKey?: string;
  model: string;
};

export class SiteGenerator {
  private client?: OpenAI;

  constructor(private readonly cfg: GeneratorConfig) {
    if (cfg.apiKey) {
      this.client = new OpenAI({ apiKey: cfg.apiKey });
    }
  }

  async create(prompt: string): Promise<GeneratedSite> {
    if (this.client) {
      return this.generateWithOpenAI(prompt);
    }

    return this.generateLocal(prompt);
  }

  async edit(current: SiteFiles, instruction: string): Promise<GeneratedSite> {
    if (this.client) {
      return this.editWithOpenAI(current, instruction);
    }

    const previousTitle = this.extractTitle(current.html);
    const mergedPrompt = `${previousTitle}. Modifica richiesta: ${instruction}`;
    return this.generateLocal(mergedPrompt);
  }

  private async generateWithOpenAI(prompt: string): Promise<GeneratedSite> {
    const response = await this.client!.chat.completions.create({
      model: this.cfg.model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Generate a small static website. Return strict JSON with keys title, html, css, js. HTML must reference ./styles.css and ./script.js. Do not include markdown."
        },
        {
          role: "user",
          content: prompt
        }
      ]
    });

    return this.parseGeneratedSite(response.choices[0]?.message.content);
  }

  private async editWithOpenAI(current: SiteFiles, instruction: string): Promise<GeneratedSite> {
    const response = await this.client!.chat.completions.create({
      model: this.cfg.model,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Edit the static website according to the user instruction. Return strict JSON with keys title, html, css, js. HTML must reference ./styles.css and ./script.js. Do not include markdown."
        },
        {
          role: "user",
          content: JSON.stringify({ current, instruction })
        }
      ]
    });

    return this.parseGeneratedSite(response.choices[0]?.message.content);
  }

  private generateLocal(prompt: string): GeneratedSite {
    const title = titleFromPrompt(prompt);
    const accent = pickAccent(prompt);

    const html = `<!doctype html>
<html lang="it">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <link rel="stylesheet" href="./styles.css" />
  </head>
  <body>
    <main>
      <section class="hero">
        <p class="eyebrow">Creato via Telegram</p>
        <h1>${escapeHtml(title)}</h1>
        <p class="lead">${escapeHtml(summaryFromPrompt(prompt))}</p>
        <a class="button" href="#contatti">Contattaci</a>
      </section>
      <section class="grid" aria-label="Punti di forza">
        <article>
          <h2>Esperienza chiara</h2>
          <p>Una pagina semplice, veloce e leggibile su telefono e desktop.</p>
        </article>
        <article>
          <h2>Contenuto mirato</h2>
          <p>Testi e struttura sono modellati sulla richiesta originale.</p>
        </article>
        <article>
          <h2>Pronto online</h2>
          <p>Il sito è statico e può essere pubblicato subito con un URL temporaneo.</p>
        </article>
      </section>
      <section id="contatti" class="contact">
        <h2>Parliamone</h2>
        <p>Scrivici per trasformare questa bozza in una versione definitiva.</p>
        <button type="button" id="cta">Richiedi informazioni</button>
      </section>
    </main>
    <script src="./script.js"></script>
  </body>
</html>`;

    const css = `:root {
  color-scheme: light;
  --accent: ${accent};
  --ink: #172026;
  --muted: #52616b;
  --paper: #fbfaf7;
  --panel: #ffffff;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  color: var(--ink);
  background: var(--paper);
}

main {
  min-height: 100vh;
}

.hero {
  min-height: 68vh;
  display: grid;
  align-content: center;
  gap: 1.25rem;
  padding: clamp(3rem, 8vw, 7rem);
  background: linear-gradient(135deg, color-mix(in srgb, var(--accent) 18%, #ffffff), #fbfaf7 58%);
}

.eyebrow {
  margin: 0;
  color: var(--accent);
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0;
}

h1,
h2,
p {
  margin-top: 0;
}

h1 {
  max-width: 12ch;
  margin-bottom: 0;
  font-size: clamp(3rem, 9vw, 7rem);
  line-height: 0.95;
  letter-spacing: 0;
}

.lead {
  max-width: 720px;
  color: var(--muted);
  font-size: clamp(1.1rem, 2vw, 1.35rem);
  line-height: 1.6;
}

.button,
button {
  width: fit-content;
  border: 0;
  border-radius: 8px;
  padding: 0.9rem 1.15rem;
  color: #ffffff;
  background: var(--accent);
  font: inherit;
  font-weight: 800;
  text-decoration: none;
  cursor: pointer;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
  padding: clamp(2rem, 6vw, 5rem);
}

article {
  min-height: 180px;
  padding: 1.5rem;
  border: 1px solid #e6e1d8;
  border-radius: 8px;
  background: var(--panel);
}

article p,
.contact p {
  color: var(--muted);
  line-height: 1.6;
}

.contact {
  padding: clamp(2rem, 6vw, 5rem);
  background: #172026;
  color: #ffffff;
}

.contact p {
  color: #d7dde1;
}

@media (max-width: 640px) {
  .hero {
    min-height: 58vh;
    padding: 2rem;
  }

  .grid,
  .contact {
    padding: 2rem;
  }
}`;

    const js = `document.getElementById("cta")?.addEventListener("click", () => {
  alert("Grazie! Questa azione può diventare un form, una chat o un link WhatsApp.");
});`;

    return { title, html, css, js };
  }

  private parseGeneratedSite(content: string | null | undefined): GeneratedSite {
    if (!content) {
      throw new Error("The generator returned an empty response.");
    }

    const parsed = JSON.parse(content) as Partial<GeneratedSite>;
    if (!parsed.title || !parsed.html || !parsed.css || typeof parsed.js !== "string") {
      throw new Error("The generator returned invalid site files.");
    }

    return {
      title: parsed.title,
      html: parsed.html,
      css: parsed.css,
      js: parsed.js
    };
  }

  private extractTitle(html: string): string {
    return html.match(/<title>(.*?)<\/title>/i)?.[1] ?? "Sito esistente";
  }
}

function titleFromPrompt(prompt: string): string {
  const cleaned = prompt
    .replace(/\s+/g, " ")
    .replace(/^(crea|genera|fammi|realizza)\s+/i, "")
    .trim();

  if (!cleaned) {
    return "Nuovo sito";
  }

  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1, 64);
}

function summaryFromPrompt(prompt: string): string {
  return `Una presenza web compatta per ${prompt.trim().replace(/[.。]+$/, "")}.`;
}

function pickAccent(prompt: string): string {
  const palette = ["#0f766e", "#b42318", "#2563eb", "#7c3aed", "#c2410c", "#047857"];
  const index = [...prompt].reduce((sum, char) => sum + char.charCodeAt(0), 0) % palette.length;
  return palette[index];
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
