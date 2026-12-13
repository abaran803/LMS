import { zodResolver } from '@hookform/resolvers/zod';
import { MailIcon } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { RESEND_LINK_COOLDOWN_SECONDS } from '@constants/auth.js';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Field, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useCooldown } from '@hooks/useCooldown.js';
import { useForgotPassword } from '@hooks/useForgotPassword.js';
import { forgotPasswordSchema } from '@schemas/authSchemas.js';

const DEFAULT_VALUES = { email: '' };

const CARD_CLASS = 'rounded-xl border bg-card p-6 text-card-foreground shadow-xs';

// /forgot-password (guests only): an email form, then a "Check your email" card. The server
// answers the same whether or not the account exists, so the card can't say more than "if".
const ForgotPasswordPage = () => {
  const { mutate: requestLink, isPending } = useForgotPassword();
  const { secondsLeft, start } = useCooldown(RESEND_LINK_COOLDOWN_SECONDS);
  // The email the last link was requested for; set, the confirmation card shows.
  const [sentTo, setSentTo] = useState(null);
  const form = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  const onSubmit = ({ email }) =>
    requestLink(
      { email },
      {
        onSuccess: () => {
          setSentTo(email);
          start();
        },
        onError: (error) => applyServerErrors(form, error),
      },
    );

  const onResend = () =>
    requestLink(
      { email: sentTo },
      {
        onSuccess: () => {
          start();
          toast.success(`If an account exists for ${sentTo}, a new link is on its way.`);
        },
        onError: (error) => toast.error(error.message),
      },
    );

  const backToSignIn = (
    <p className="text-center text-muted-foreground">
      Remembered it?{' '}
      <Link to={ROUTES.LOGIN} className="font-medium text-primary hover:underline">
        Back to sign in
      </Link>
    </p>
  );

  if (sentTo) {
    return (
      <div className="space-y-4">
        <div className={`${CARD_CLASS} space-y-6`}>
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <MailIcon className="size-5.5" aria-hidden="true" />
          </span>

          <div className="space-y-1">
            <h1 className="text-2xl font-semibold">Check your email</h1>
            <p className="text-muted-foreground">
              If an account exists for{' '}
              <strong className="font-medium text-foreground">{sentTo}</strong>, a password reset
              link is on its way. It works for 1 hour.
            </p>
          </div>

          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              disabled={isPending || secondsLeft > 0}
              onClick={onResend}
            >
              {isPending && <Spinner />}
              {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : 'Resend link'}
            </Button>
            <Button variant="ghost" className="w-full" onClick={() => setSentTo(null)}>
              Use a different email
            </Button>
          </div>
        </div>

        {backToSignIn}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={CARD_CLASS}>
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold">Reset your password</h1>
          <p className="text-muted-foreground">Enter your email and we’ll send you a reset link.</p>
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
              Send reset link
            </Button>
          </FieldGroup>
        </form>
      </div>

      {backToSignIn}
    </div>
  );
};

export default ForgotPasswordPage;
