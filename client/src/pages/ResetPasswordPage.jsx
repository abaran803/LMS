import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import BadLinkCard from '@components/BadLinkCard.jsx';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { ROUTES } from '@constants/routes.js';
import { USER_LIMITS } from '@constants/user.js';
import PasswordInput from '@core/PasswordInput.jsx';
import { Button } from '@core/ui/button.jsx';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useResetPassword } from '@hooks/useResetPassword.js';
import { resetPasswordSchema } from '@schemas/authSchemas.js';
import ApiError from '@services/ApiError.js';

const DEFAULT_VALUES = { password: '', confirmPassword: '' };

const FIELDS = [
  { name: 'password', label: 'New password' },
  { name: 'confirmPassword', label: 'Confirm new password' },
];

// The token is refused (used, replaced, expired) or not token-shaped (a 422 on `token`).
const isBadLinkError = (apiError) =>
  apiError.code === ERROR_CODES.ACCOUNT_TOKEN_INVALID ||
  (apiError.code === ERROR_CODES.VALIDATION_ERROR &&
    Array.isArray(apiError.details) &&
    apiError.details.some(({ field }) => field === 'token'));

// /reset-password?token=…, opened from the emailed link (open to everyone). The token can only
// be checked on submit; a missing or refused one swaps the form for a "This link doesn't work"
// card. On success the server has signed out every session (`useResetPassword` drops this
// browser's), so the user signs in again with the new password.
const ResetPasswordPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [isBadLink, setIsBadLink] = useState(false);
  const { mutate: reset, isPending } = useResetPassword();
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  const handleError = (error) => {
    const apiError = ApiError.from(error);
    if (isBadLinkError(apiError)) {
      setIsBadLink(true);
      return;
    }
    applyServerErrors(form, apiError);
  };

  // `confirmPassword` stays in the form; the server takes the token and `password`.
  const onSubmit = ({ password }) =>
    reset(
      { token, password },
      {
        onSuccess: () => {
          navigate(ROUTES.LOGIN, { replace: true });
          toast.success('Password updated. Sign in with your new password.');
        },
        onError: handleError,
      },
    );

  if (!token || isBadLink) {
    return (
      <BadLinkCard description="It may have been used already, replaced by a newer link, or expired (reset links last 1 hour).">
        <Button asChild>
          <Link to={ROUTES.FORGOT_PASSWORD}>Request a new link</Link>
        </Button>
      </BadLinkCard>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold">Choose a new password</h1>
        <p className="text-muted-foreground">
          You’ll be signed out everywhere, then sign in with the new password.
        </p>
      </div>

      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          {FIELDS.map(({ name, label }) => (
            <Controller
              key={name}
              name={name}
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor={name}>{label}</FieldLabel>
                  <PasswordInput
                    {...field}
                    id={name}
                    autoComplete="new-password"
                    disabled={isPending}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          ))}

          <FieldDescription>
            At least {USER_LIMITS.PASSWORD_MIN} characters, with an uppercase letter, a lowercase
            letter and a digit.
          </FieldDescription>

          {serverError && (
            <p
              role="alert"
              className="rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive"
            >
              {serverError.message}
            </p>
          )}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Spinner />}
            Update password
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
};

export default ResetPasswordPage;
