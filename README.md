# Telegram Site Builder

Un MVP per creare, modificare, visualizzare e pubblicare piccoli siti web via Telegram.

## Cosa fa

- riceve richieste da Telegram;
- crea un sito statico da una descrizione;
- applica modifiche successive sul sito;
- genera URL temporanei di preview;
- pubblica il sito su uno slug stabile;
- serve i siti via HTTP, pronto per essere esposto con un tunnel o un reverse proxy.

## Avvio con Docker

1. Crea un bot con BotFather e copia il token.
2. Copia la configurazione:

```bash
cp .env.example .env
```

3. Compila `.env`:

```bash
TELEGRAM_BOT_TOKEN=123456:token
PUBLIC_BASE_URL=http://localhost:8080
PORT=8080
```

4. Avvia:

```bash
docker compose up --build
```

Il bot userà long polling, quindi non serve configurare webhook Telegram nella prima versione.

## Comandi Telegram

- `/new landing page per una pizzeria artigianale a Milano`
- `/edit rendila più elegante, aggiungi menu degustazione e CTA per prenotare`
- `/preview`
- `/publish`
- `/sites`
- `/help`

## Dominio temporaneo

In locale gli URL sono del tipo:

```text
http://localhost:8080/preview/:slug
http://localhost:8080/site/:slug
```

Per avere un dominio temporaneo pubblico, avvia un tunnel verso la porta `8080` e imposta `PUBLIC_BASE_URL` al dominio generato, per esempio:

```bash
PUBLIC_BASE_URL=https://nome-temporaneo.trycloudflare.com
```

Puoi usare Cloudflare Tunnel, ngrok o un reverse proxy con Traefik/Caddy. L’app non dipende da un provider specifico.

## Generazione siti

Se `OPENAI_API_KEY` è configurata, il sistema usa OpenAI per generare e modificare HTML/CSS/JS. Senza chiave, usa un generatore locale deterministico, utile per sviluppo e demo.

## Struttura

- `src/bot.ts`: flusso Telegram.
- `src/server.ts`: server HTTP e route siti.
- `src/site-generator.ts`: generazione e modifica dei siti.
- `src/store.ts`: persistenza JSON su volume Docker.
- `sites/`: output statico generato.
- `data/`: database locale.
