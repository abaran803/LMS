import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { toast } from 'sonner';

import { ROUTES } from '@constants/routes.js';
import PasswordInput from '@core/PasswordInput.jsx';
import { Button } from '@core/ui/button.jsx';
import { Field, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useRegister } from '@hooks/useRegister.js';
import { registerSchema } from '@schemas/authSchemas.js';

const DEFAULT_VALUES = { name: '', email: '', password: '', confirmPassword: '' };

const FIELDS = [
  { name: 'name', label: 'Full name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', isPassword: true, autoComplete: 'new-password' },
  {
    name: 'confirmPassword',
    label: 'Confirm password',
    isPassword: true,
    autoComplete: 'new-password',
  },
];

const RegisterPage = () => {
  const navigate = useNavigate();
  const { mutate: register, isPending } = useRegister();
  const form = useForm({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  // `confirmPassword` stays in the form; the server takes only these three.
  const onSubmit = ({ name, email, password }) =>
    register(
      { name, email, password },
      {
        onSuccess: () => {
          toast.success('Account created. Check your email for the verification link.');
          navigate(ROUTES.VERIFY_EMAIL, { replace: true });
        },
        onError: (error) => applyServerErrors(form, error),
      },
    );

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-semibold">Create an account</h1>
          <p className="text-muted-foreground">Sign up to browse and borrow books.</p>
        </div>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            {FIELDS.map(({ name, label, type = 'text', isPassword, autoComplete }) => (
              <Controller
                key={name}
                name={name}
                control={form.control}
                render={({ field, fieldState }) => {
                  const InputComponent = isPassword ? PasswordInput : Input;
                  return (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={name}>{label}</FieldLabel>
                      <InputComponent
                        {...field}
                        id={name}
                        {...(!isPassword && { type })}
                        autoComplete={autoComplete}
                        disabled={isPending}
                        aria-invalid={fieldState.invalid}
                      />
                      <FieldError errors={[fieldState.error]} />
                    </Field>
                  );
                }}
              />
            ))}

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
              Create account
            </Button>
          </FieldGroup>
        </form>
      </div>

      <p className="text-center text-muted-foreground">
        Already have an account?{' '}
        <Link to={ROUTES.LOGIN} className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default RegisterPage;
