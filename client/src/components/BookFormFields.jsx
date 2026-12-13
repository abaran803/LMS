import { Controller } from 'react-hook-form';

import { BOOK_LIMITS } from '@constants/book.js';
import { Field, FieldError, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Textarea } from '@core/ui/textarea.jsx';
import { cn } from '@utils/cn.js';

// In the order shown; `wide` fields take both columns.
const FIELDS = [
  { name: 'title', label: 'Title *', wide: true, placeholder: 'e.g. The Pragmatic Programmer' },
  { name: 'author', label: 'Author *', wide: true, placeholder: 'e.g. Andrew Hunt, David Thomas' },
  { name: 'isbn', label: 'ISBN', placeholder: '10 or 13 digits' },
  {
    name: 'publishedYear',
    label: 'Published year',
    placeholder: 'e.g. 1999',
    inputMode: 'numeric',
  },
  { name: 'publisher', label: 'Publisher' },
  { name: 'genre', label: 'Genre', placeholder: 'e.g. Technology' },
];

/**
 * The inputs of the add and edit book forms: title and author (required), ISBN, published year,
 * publisher, genre and description, in a two-column grid. `idPrefix` keeps the input ids unique
 * when both forms are on the page.
 */
const BookFormFields = ({ control, idPrefix, disabled }) => {
  const fieldId = (name) => `${idPrefix}-${name}`;

  return (
    <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2">
      {FIELDS.map(({ name, label, wide, ...inputProps }) => (
        <Controller
          key={name}
          name={name}
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid} className={cn(wide && 'sm:col-span-2')}>
              <FieldLabel htmlFor={fieldId(name)}>{label}</FieldLabel>
              <Input
                {...field}
                {...inputProps}
                id={fieldId(name)}
                autoComplete="off"
                disabled={disabled}
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
      ))}

      <Controller
        name="description"
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
            <FieldLabel htmlFor={fieldId('description')}>Description</FieldLabel>
            <Textarea
              {...field}
              id={fieldId('description')}
              rows={3}
              placeholder={`Up to ${BOOK_LIMITS.DESCRIPTION_MAX} characters`}
              disabled={disabled}
              aria-invalid={fieldState.invalid}
              className="max-h-60"
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
    </div>
  );
};

export default BookFormFields;
