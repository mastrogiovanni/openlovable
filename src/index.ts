import { config } from "./config.js";
import { startBot } from "./bot.js";
import { startServer } from "./server.js";
import { SiteFileStore } from "./site-files.js";
import { SiteGenerator } from "./site-generator.js";
import { Store } from "./store.js";

const store = new Store(config.DATABASE_PATH);
const files = new SiteFileStore(config.SITES_ROOT);
const generator = new SiteGenerator({
  apiKey: config.OPENAI_API_KEY || undefined,
  model: config.OPENAI_MODEL
});

startServer({
  store,
  files,
  port: config.PORT
});

startBot({
  token: config.TELEGRAM_BOT_TOKEN,
  publicBaseUrl: config.PUBLIC_BASE_URL,
  store,
  files,
  generator
});
