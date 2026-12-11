import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { ERROR_CODES } from '@constants/errorCodes.js';
import { USER_LIMITS } from '@constants/user.js';
import PasswordInput from '@core/PasswordInput.jsx';
import { Button } from '@core/ui/button.jsx';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useChangePassword } from '@hooks/useChangePassword.js';
import { changePasswordSchema } from '@schemas/authSchemas.js';
import ApiError from '@services/ApiError.js';

const DEFAULT_VALUES = { currentPassword: '', newPassword: '', confirmPassword: '' };

const FIELDS = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password' },
];

// The "Change password" card on the profile page.
const ChangePasswordForm = () => {
  const { mutate: changePassword, isPending } = useChangePassword();
  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  // The server's only 400 here is a wrong current password, so it goes on that field; anything
  // else (422 details, rate limit, network) is handled as on every form.
  const handleError = (error) => {
    const apiError = ApiError.from(error);
    if (apiError.code === ERROR_CODES.BAD_REQUEST) {
      form.setError(
        'currentPassword',
        { type: 'server', message: apiError.message },
        { shouldFocus: true },
      );
      return;
    }
    applyServerErrors(form, apiError);
  };

  // `confirmPassword` stays in the form; the server takes only these two.
  const onSubmit = ({ currentPassword, newPassword }) =>
    changePassword(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          form.reset(DEFAULT_VALUES);
          toast.success('Password updated. Other devices were signed out.');
        },
        onError: handleError,
      },
    );

  return (
    <section className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
      <div className="mb-6 space-y-1">
        <h2 className="text-lg font-semibold">Change password</h2>
        <p className="text-muted-foreground">
          You&apos;ll stay signed in on this device. Other devices are signed out.
        </p>
      </div>

      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          <div className="grid items-start gap-4 md:grid-cols-3">
            {FIELDS.map(({ name, label, autoComplete }) => (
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
                      autoComplete={autoComplete}
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            ))}
          </div>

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

          <div>
            <Button type="submit" variant="outline" disabled={isPending}>
              {isPending && <Spinner />}
              Update password
            </Button>
          </div>
        </FieldGroup>
      </form>
    </section>
  );
};

export default ChangePasswordForm;
