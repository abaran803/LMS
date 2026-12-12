import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { Button } from '@core/ui/button.jsx';
import { Field, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { useUpdateProfile } from '@hooks/useUpdateProfile.js';
import { profileSchema } from '@schemas/userSchemas.js';
import { formatDate } from '@utils/date.js';
import { getInitials } from '@utils/user.js';

const PHONE_PAIR = ['countryCode', 'phoneNumber'];

const ADDRESS_FIELDS = [
  { name: 'address', label: 'Address', autoComplete: 'street-address' },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'state', label: 'State', autoComplete: 'address-level1' },
  { name: 'country', label: 'Country', autoComplete: 'country-name' },
  { name: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
];

// The user's profile as form values: every field a string, `null` as ''.
const toFormValues = (user) => ({
  name: user.name ?? '',
  countryCode: user.countryCode ?? '',
  phoneNumber: user.phoneNumber ?? '',
  address: user.address ?? '',
  city: user.city ?? '',
  state: user.state ?? '',
  country: user.country ?? '',
  postalCode: user.postalCode ?? '',
});

// Only the fields the user changed; the server takes the phone pair together, so a change to
// either one sends both.
const pickChanged = (values, dirtyFields) => {
  const changed = Object.fromEntries(Object.entries(values).filter(([name]) => dirtyFields[name]));
  if (PHONE_PAIR.some((name) => name in changed)) {
    PHONE_PAIR.forEach((name) => {
      changed[name] = values[name];
    });
  }
  return changed;
};

// One text input wired to the form.
const TextField = ({ control, name, label, disabled, ...inputProps }) => (
  <Controller
    name={name}
    control={control}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={name}>{label}</FieldLabel>
        <Input
          {...field}
          {...inputProps}
          id={name}
          disabled={disabled}
          aria-invalid={fieldState.invalid}
        />
        <FieldError errors={[fieldState.error]} />
      </Field>
    )}
  />
);

// The "Personal details" card on the profile page. Starts from the session user; Save sends only
// what changed and stays disabled until something has.
const ProfileDetailsForm = () => {
  const user = useCurrentUser();
  const { mutate: updateProfile, isPending } = useUpdateProfile();
  const form = useForm({
    resolver: zodResolver(profileSchema),
    mode: 'onTouched',
    defaultValues: toFormValues(user),
  });
  const { isDirty, dirtyFields } = form.formState;
  const serverError = form.formState.errors.root?.server;

  const onSubmit = (values) =>
    updateProfile(pickChanged(values, dirtyFields), {
      onSuccess: (updatedUser) => {
        form.reset(toFormValues(updatedUser));
        toast.success('Profile updated');
      },
      onError: (error) => applyServerErrors(form, error),
    });

  return (
    <section className="rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
      <div className="mb-6 flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-info-soft text-xl font-bold text-info"
        >
          {getInitials(user.name)}
        </span>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Personal details</h2>
          <p className="text-muted-foreground">Member since {formatDate(user.createdAt)}</p>
        </div>
      </div>

      <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <FieldGroup>
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              control={form.control}
              name="name"
              label="Full name"
              autoComplete="name"
              disabled={isPending}
            />

            <Field>
              <FieldLabel htmlFor="email">
                Email
                {user.emailVerifiedAt && (
                  <span className="rounded-full bg-primary-soft px-2 text-xs font-semibold text-primary">
                    Verified
                  </span>
                )}
              </FieldLabel>
              <Input id="email" type="email" value={user.email} readOnly className="bg-muted" />
            </Field>

            <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-2">
              <TextField
                control={form.control}
                name="countryCode"
                label="Code"
                type="tel"
                autoComplete="tel-country-code"
                placeholder="+91"
                disabled={isPending}
              />
              <TextField
                control={form.control}
                name="phoneNumber"
                label="Phone"
                type="tel"
                autoComplete="tel-national"
                disabled={isPending}
              />
            </div>

            {ADDRESS_FIELDS.map(({ name, label, autoComplete }) => (
              <TextField
                key={name}
                control={form.control}
                name={name}
                label={label}
                autoComplete={autoComplete}
                disabled={isPending}
              />
            ))}
          </div>

          {serverError && (
            <p
              role="alert"
              className="rounded-md bg-destructive-soft px-3 py-2 text-sm text-destructive"
            >
              {serverError.message}
            </p>
          )}

          <div>
            <Button type="submit" disabled={!isDirty || isPending}>
              {isPending && <Spinner />}
              Save changes
            </Button>
          </div>
        </FieldGroup>
      </form>
    </section>
  );
};

export default ProfileDetailsForm;
