import envSchema from './env.schema.js';

const result = envSchema.safeParse(import.meta.env);

if (!result.success) {
  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment config (see client/.env.example):\n${problems}`);
}

const env = result.data;

// The app's settings. Read them from here, never from import.meta.env directly.
const config = Object.freeze({
  mode: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
  api: Object.freeze({
    baseUrl: env.VITE_API_BASE_URL,
  }),
});

export default config;
