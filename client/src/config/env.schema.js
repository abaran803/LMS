import { z } from 'zod';

// Either a same-origin path ("/api/v1") or an absolute http(s) URL, without a trailing "/".
const baseUrl = z
  .string()
  .trim()
  .min(1)
  .refine((value) => value.startsWith('/') || /^https?:\/\/[^/]/.test(value), {
    message: 'must be a path starting with "/" or an http(s) URL',
  })
  .refine((value) => value === '/' || !value.endsWith('/'), {
    message: 'must not end with "/"',
  });

// Optional; an empty value counts as unset.
const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

// Every VITE_* variable the app reads. Keep in step with .env.example.
const envSchema = z.object({
  VITE_API_BASE_URL: baseUrl,
  // Dev only: the seeded accounts the dev sign-in tab uses (see .env.example).
  VITE_DEV_ADMIN_EMAIL: optionalString,
  VITE_DEV_ADMIN_PASSWORD: optionalString,
  VITE_DEV_USER_EMAIL: optionalString,
  VITE_DEV_USER_PASSWORD: optionalString,
});

export default envSchema;
