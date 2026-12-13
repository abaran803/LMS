import envSchema from './env.schema.js';

const result = envSchema.safeParse(import.meta.env);

if (!result.success) {
  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Invalid environment config (see client/.env.example):\n${problems}`);
}

const env = result.data;

// Dev sign-in accounts: only in dev, and only those with both an email and a password.
const devAccounts = import.meta.env.DEV
  ? [
      {
        accountType: 'admin',
        email: env.VITE_DEV_ADMIN_EMAIL,
        password: env.VITE_DEV_ADMIN_PASSWORD,
      },
      { accountType: 'user', email: env.VITE_DEV_USER_EMAIL, password: env.VITE_DEV_USER_PASSWORD },
    ].filter(({ email, password }) => email && password)
  : [];

// The app's settings. Read them from here, never from import.meta.env directly.
const config = Object.freeze({
  mode: import.meta.env.MODE,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
  api: Object.freeze({
    baseUrl: env.VITE_API_BASE_URL,
  }),
  // `[{ accountType, email, password }]`, empty outside dev. Read by `DevSignInTab`.
  devAccounts: Object.freeze(devAccounts.map((account) => Object.freeze(account))),
});

export default config;
