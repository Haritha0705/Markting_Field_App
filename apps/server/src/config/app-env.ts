/**
 * Which environment the server runs in, and the env file it reads.
 *
 *   development → .env.development (local database)
 *   qa          → .env.qa          (local QA database)
 *   production  → .env.production  (Neon)
 *
 * Set APP_ENV to choose. On Vercel it defaults to production, where settings
 * come from the Vercel dashboard (values already in process.env always win
 * over the file).
 */
export const APP_ENVS = ['development', 'qa', 'production'] as const;
export type AppEnv = (typeof APP_ENVS)[number];

const requested = process.env.APP_ENV || (process.env.VERCEL ? 'production' : 'development');

if (!APP_ENVS.includes(requested as AppEnv)) {
  throw new Error(`Unknown APP_ENV "${requested}". Use one of: ${APP_ENVS.join(', ')}`);
}

export const APP_ENV = requested as AppEnv;
export const ENV_FILE = `.env.${APP_ENV}`;
