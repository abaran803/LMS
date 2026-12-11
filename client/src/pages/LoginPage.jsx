import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';

import ResendVerificationButton from '@components/ResendVerificationButton.jsx';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { ROUTES } from '@constants/routes.js';
import PasswordInput from '@core/PasswordInput.jsx';
import { Button } from '@core/ui/button.jsx';
import { Field, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useLogin } from '@hooks/useLogin.js';
import { loginSchema } from '@schemas/authSchemas.js';

const DEFAULT_VALUES = { email: '', password: '' };

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { mutate: login, isPending } = useLogin();
  const form = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;
  // The email of the last attempt refused for an unverified email (grace period over), to send a
  // new link to. Kept apart from the field, which the user may have edited since.
  const [unverifiedEmail, setUnverifiedEmail] = useState(null);
  const showResend = serverError?.type === ERROR_CODES.EMAIL_NOT_VERIFIED && unverifiedEmail;

  // Back to the page `RequireAuth` sent them from, else the catalogue. An unverified account (in
  // its grace period) goes to the verify-email page instead.
  const onSubmit = (credentials) =>
    login(credentials, {
      onSuccess: ({ user }) => {
        const destination = user.emailVerifiedAt
          ? (location.state?.from ?? ROUTES.BOOKS)
          : ROUTES.VERIFY_EMAIL;
        navigate(destination, { replace: true });
      },
      onError: (error) => {
        const apiError = applyServerErrors(form, error);
        if (apiError.code === ERROR_CODES.EMAIL_NOT_VERIFIED) setUnverifiedEmail(credentials.email);
      },
    });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold">Sign in</h1>
          <p className="text-muted-foreground">Welcome back. Sign in to your library account.</p>
        </div>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    {...field}
                    id="email"
                    type="email"
                    autoComplete="email"
                    disabled={isPending}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="password"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <div className="flex items-center justify-between gap-2">
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <Link
                      to={ROUTES.FORGOT_PASSWORD}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <PasswordInput
                    {...field}
                    id="password"
                    autoComplete="current-password"
                    disabled={isPending}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            {serverError && (
              <div
                role="alert"
                className="space-y-1 rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive"
              >
                <p>{serverError.message}</p>
                {showResend && (
                  <ResendVerificationButton
                    email={unverifiedEmail}
                    variant="link"
                    className="h-auto p-0 font-medium text-destructive"
                  >
                    Send a new verification link
                  </ResendVerificationButton>
                )}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending && <Spinner />}
              Sign in
            </Button>
          </FieldGroup>
        </form>
      </div>

      <p className="text-center text-muted-foreground">
        New here?{' '}
        <Link to={ROUTES.REGISTER} className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
};

export default LoginPage;
