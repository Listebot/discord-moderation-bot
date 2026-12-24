import "dotenv/config";
import { z } from "zod";
const schema = z.object({
  DISCORD_TOKEN: z.string().min(1),
  DISCORD_CLIENT_ID: z.string().regex(/^\d{17,20}$/),
  DISCORD_DEV_GUILD_ID: z.string().regex(/^\d{17,20}$/).optional(),
  DATABASE_URL: z.string().min(1),
  ENABLE_MESSAGE_CONTENT: z.enum(["true","false"]).default("false"),
  LOG_LEVEL: z.enum(["fatal","error","warn","info","debug","trace","silent"]).default("info")
});
export const env = schema.parse({
  ...process.env,
  DISCORD_DEV_GUILD_ID: process.env.DISCORD_DEV_GUILD_ID || undefined
});
