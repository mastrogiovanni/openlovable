import "dotenv/config";
import { z } from "zod";

const EnvSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(1, "TELEGRAM_BOT_TOKEN is required"),
  PUBLIC_BASE_URL: z.string().url().default("http://localhost:8080"),
  PORT: z.coerce.number().int().positive().default(8080),
  DATABASE_PATH: z.string().default("./data/openlovable.sqlite"),
  SITES_ROOT: z.string().default("./sites"),
  OPENAI_API_KEY: z.string().optional().or(z.literal("")),
  OPENAI_MODEL: z.string().default("gpt-4.1-mini")
});

export const config = EnvSchema.parse(process.env);
