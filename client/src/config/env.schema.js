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

// Every VITE_* variable the app reads. Keep in step with .env.example.
const envSchema = z.object({
  VITE_API_BASE_URL: baseUrl,
});

export default envSchema;
