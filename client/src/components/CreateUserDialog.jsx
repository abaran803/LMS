import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { USER_LIMITS } from '@constants/user.js';
import PasswordInput from '@core/PasswordInput.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@core/ui/dialog.jsx';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Switch } from '@core/ui/switch.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useCreateUser } from '@hooks/useCreateUser.js';
import { createUserSchema } from '@schemas/userSchemas.js';
import ApiError from '@services/ApiError.js';

const DEFAULT_VALUES = {
  name: '',
  email: '',
  password: '',
  accountType: ACCOUNT_TYPES.USER,
  isActive: true,
};

/**
 * The "Add user" button of the admin user list and the dialog it opens: name, email, a temporary
 * password, account type and active status. On success the dialog closes and the lists refetch.
 */
const CreateUserDialog = () => {
  const [open, setOpen] = useState(false);
  const { mutate: createUser, isPending } = useCreateUser();
  const form = useForm({
    resolver: zodResolver(createUserSchema),
    mode: 'onTouched',
    defaultValues: DEFAULT_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  // Closing (Cancel, ×, Escape, outside click) throws the input away. Not while it is sending.
  const handleOpenChange = (nextOpen) => {
    if (isPending) return;
    if (!nextOpen) form.reset(DEFAULT_VALUES);
    setOpen(nextOpen);
  };

  // A taken email is a 409 `CONFLICT`, so it goes on the email field; anything else (422
  // details, network) is handled as on every form.
  const handleError = (error) => {
    const apiError = ApiError.from(error);
    if (apiError.code === ERROR_CODES.CONFLICT) {
      form.setError('email', { type: 'server', message: apiError.message }, { shouldFocus: true });
      return;
    }
    applyServerErrors(form, apiError);
  };

  const onSubmit = (values) =>
    createUser(values, {
      onSuccess: (user) => {
        form.reset(DEFAULT_VALUES);
        setOpen(false);
        toast.success(`${user.name} added`, {
          description: 'They can sign in with the temporary password.',
        });
      },
      onError: handleError,
    });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon />
          Add user
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Add a user</DialogTitle>
          <DialogDescription>
            They sign in with the temporary password, then verify their email.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="create-user-name">Full name</FieldLabel>
                  <Input
                    {...field}
                    id="create-user-name"
                    autoComplete="off"
                    disabled={isPending}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="email"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="create-user-email">Email</FieldLabel>
                  <Input
                    {...field}
                    id="create-user-email"
                    type="email"
                    autoComplete="off"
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
                  <FieldLabel htmlFor="create-user-password">Temporary password</FieldLabel>
                  <PasswordInput
                    {...field}
                    id="create-user-password"
                    autoComplete="new-password"
                    disabled={isPending}
                    aria-invalid={fieldState.invalid}
                  />
                  <FieldDescription>
                    At least {USER_LIMITS.PASSWORD_MIN} characters, with an uppercase letter, a
                    lowercase letter and a digit.
                  </FieldDescription>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="accountType"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="create-user-account-type">Account type</FieldLabel>
                  <Select
                    name={field.name}
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={isPending}
                  >
                    <SelectTrigger
                      ref={field.ref}
                      id="create-user-account-type"
                      onBlur={field.onBlur}
                      aria-invalid={fieldState.invalid}
                      className="w-full"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ACCOUNT_TYPES.USER}>Member</SelectItem>
                      <SelectItem value={ACCOUNT_TYPES.ADMIN}>Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              name="isActive"
              control={form.control}
              render={({ field }) => (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="create-user-active">Account is active</FieldLabel>
                    <FieldDescription>A deactivated account can&apos;t sign in.</FieldDescription>
                  </FieldContent>
                  <Switch
                    ref={field.ref}
                    id="create-user-active"
                    name={field.name}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    onBlur={field.onBlur}
                    disabled={isPending}
                  />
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

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isPending}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={isPending}>
                {isPending && <Spinner />}
                Add user
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateUserDialog;
