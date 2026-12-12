import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { PencilIcon } from 'lucide-react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import { ACCOUNT_TYPES } from '@constants/accountType.js';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { PHONE_PAIR } from '@constants/user.js';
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
  FieldLegend,
  FieldSet,
} from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@core/ui/select.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Switch } from '@core/ui/switch.jsx';
import { applyServerErrors, pickDirtyValues } from '@helpers/form.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { useUpdateUser } from '@hooks/useUpdateUser.js';
import { updateUserSchema } from '@schemas/userSchemas.js';
import ApiError from '@services/ApiError.js';

const ADDRESS_FIELDS = [
  { name: 'address', label: 'Address' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'country', label: 'Country' },
  { name: 'postalCode', label: 'Postal code' },
];

// The user as form values: every text field a string, `null` as ''.
const toFormValues = (user) => ({
  name: user.name ?? '',
  email: user.email ?? '',
  accountType: user.accountType,
  isActive: user.isActive,
  countryCode: user.countryCode ?? '',
  phoneNumber: user.phoneNumber ?? '',
  address: user.address ?? '',
  city: user.city ?? '',
  state: user.state ?? '',
  country: user.country ?? '',
  postalCode: user.postalCode ?? '',
});

const fieldId = (name) => `edit-user-${name}`;

// One text input wired to the form.
const TextField = ({ control, name, label, disabled, description, ...inputProps }) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={fieldId(name)}>{label}</FieldLabel>
        <Input
          {...field}
          {...inputProps}
          id={fieldId(name)}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={fieldState.invalid}
        />
        {!fieldState.invalid && description}
        <FieldError errors={[fieldState.error]} />
      </Field>
    )}
  />
);

/**
 * The "Edit" button on an admin's user details page and the dialog it opens: every field the
 * server lets an admin change. Save sends only what changed and stays disabled until something
 * has. On your own account, account type and status are shown but locked (the server refuses
 * them). A changed email shows that the new address must be verified.
 */
const EditUserDialog = ({ user }) => {
  const [open, setOpen] = useState(false);
  const currentUser = useCurrentUser();
  const isSelf = currentUser?.id === user.id;
  const { mutate: updateUser, isPending } = useUpdateUser();
  const form = useForm({
    resolver: zodResolver(updateUserSchema),
    mode: 'onTouched',
    defaultValues: toFormValues(user),
  });
  const { isDirty, dirtyFields } = form.formState;
  const serverError = form.formState.errors.root?.server;
  const email = useWatch({ control: form.control, name: 'email' });
  const isNewEmail = email.trim().toLowerCase() !== user.email;

  // Opening starts from the user as shown now; closing (Cancel, ×, Escape, outside click)
  // throws the input away. Not while it is sending.
  const handleOpenChange = (nextOpen) => {
    if (isPending) return;
    if (nextOpen) form.reset(toFormValues(user));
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

  const onSubmit = (values) => {
    // Only what changed; a change to either phone field sends both, as the server needs.
    const body = pickDirtyValues(values, dirtyFields, [PHONE_PAIR]);
    updateUser(
      { userId: user.id, body },
      {
        onSuccess: (updatedUser) => {
          setOpen(false);
          toast.success(`${updatedUser.name} updated`, {
            description:
              body.email && !updatedUser.emailVerifiedAt
                ? 'They need to verify the new email address.'
                : undefined,
          });
        },
        onError: handleError,
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <PencilIcon />
          Edit
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Edit user</DialogTitle>
          <DialogDescription>
            Change {user.name}&apos;s details. The password can only be changed by its owner.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <FieldSet>
              <FieldLegend>Account</FieldLegend>
              <FieldGroup>
                <div className="grid items-start gap-4 sm:grid-cols-2">
                  <TextField
                    control={form.control}
                    name="name"
                    label="Full name"
                    disabled={isPending}
                  />
                  <TextField
                    control={form.control}
                    name="email"
                    label="Email"
                    type="email"
                    disabled={isPending}
                    description={
                      isNewEmail && (
                        <FieldDescription className="text-warning">
                          The new address will need to be verified.
                        </FieldDescription>
                      )
                    }
                  />
                </div>

                <Controller
                  name="accountType"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel htmlFor={fieldId('account-type')}>Account type</FieldLabel>
                      <Select
                        name={field.name}
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={isPending || isSelf}
                      >
                        <SelectTrigger
                          ref={field.ref}
                          id={fieldId('account-type')}
                          onBlur={field.onBlur}
                          aria-invalid={fieldState.invalid}
                          className="w-full sm:w-1/2"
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
                    <Field orientation="horizontal" data-disabled={isSelf || undefined}>
                      <FieldContent>
                        <FieldLabel htmlFor={fieldId('active')}>Account is active</FieldLabel>
                        <FieldDescription>
                          A deactivated account can&apos;t sign in.
                        </FieldDescription>
                      </FieldContent>
                      <Switch
                        ref={field.ref}
                        id={fieldId('active')}
                        name={field.name}
                        checked={field.value}
                        onCheckedChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={isPending || isSelf}
                      />
                    </Field>
                  )}
                />

                {isSelf && (
                  <FieldDescription>
                    You can&apos;t change your own account type or status.
                  </FieldDescription>
                )}
              </FieldGroup>
            </FieldSet>

            <FieldSet>
              <FieldLegend>Contact &amp; address</FieldLegend>
              <div className="grid items-start gap-4 sm:grid-cols-2">
                <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-2">
                  <TextField
                    control={form.control}
                    name="countryCode"
                    label="Code"
                    type="tel"
                    placeholder="+91"
                    disabled={isPending}
                  />
                  <TextField
                    control={form.control}
                    name="phoneNumber"
                    label="Phone"
                    type="tel"
                    disabled={isPending}
                  />
                </div>
                {ADDRESS_FIELDS.map(({ name, label }) => (
                  <TextField
                    key={name}
                    control={form.control}
                    name={name}
                    label={label}
                    disabled={isPending}
                  />
                ))}
              </div>
            </FieldSet>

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
              <Button type="submit" disabled={!isDirty || isPending}>
                {isPending && <Spinner />}
                Save changes
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditUserDialog;
