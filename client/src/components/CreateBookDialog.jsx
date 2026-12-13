import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { BOOK_LIMITS } from '@constants/book.js';
import { ERROR_CODES } from '@constants/errorCodes.js';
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@core/ui/field.jsx';
import { Input } from '@core/ui/input.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Textarea } from '@core/ui/textarea.jsx';
import { applyServerErrors } from '@helpers/form.js';
import { useCreateBook } from '@hooks/useCreateBook.js';
import { createBookSchema } from '@schemas/bookSchemas.js';
import ApiError from '@services/ApiError.js';

const DEFAULT_VALUES = {
  title: '',
  author: '',
  isbn: '',
  publishedYear: '',
  publisher: '',
  genre: '',
  description: '',
};

/**
 * The "Add book" button of the admin books page and the dialog it opens: title and author
 * (required), ISBN, published year, publisher, genre and description. On success the dialog
 * closes and the book lists refetch.
 */
const CreateBookDialog = () => {
  const [open, setOpen] = useState(false);
  const { mutate: createBook, isPending } = useCreateBook();
  const form = useForm({
    resolver: zodResolver(createBookSchema),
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

  // A taken ISBN is a 409 `CONFLICT`, so it goes on the ISBN field; anything else (422 details,
  // network) is handled as on every form.
  const handleError = (error) => {
    const apiError = ApiError.from(error);
    if (apiError.code === ERROR_CODES.CONFLICT) {
      form.setError('isbn', { type: 'server', message: apiError.message }, { shouldFocus: true });
      return;
    }
    applyServerErrors(form, apiError);
  };

  const onSubmit = (values) =>
    createBook(values, {
      onSuccess: (book) => {
        form.reset(DEFAULT_VALUES);
        setOpen(false);
        toast.success(`“${book.title}” added`, {
          description: 'It is in the catalogue and available to borrow.',
        });
      },
      onError: handleError,
    });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <PlusIcon />
          Add book
        </Button>
      </DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Add a book</DialogTitle>
          <DialogDescription>
            New books start as available. Borrowing and reservations change availability.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2">
              <Controller
                name="title"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
                    <FieldLabel htmlFor="create-book-title">Title *</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-title"
                      placeholder="e.g. The Pragmatic Programmer"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="author"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
                    <FieldLabel htmlFor="create-book-author">Author *</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-author"
                      placeholder="e.g. Andrew Hunt, David Thomas"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="isbn"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-book-isbn">ISBN</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-isbn"
                      placeholder="10 or 13 digits"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="publishedYear"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-book-year">Published year</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-year"
                      inputMode="numeric"
                      placeholder="e.g. 1999"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="publisher"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-book-publisher">Publisher</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-publisher"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="genre"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="create-book-genre">Genre</FieldLabel>
                    <Input
                      {...field}
                      id="create-book-genre"
                      placeholder="e.g. Technology"
                      autoComplete="off"
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                name="description"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid} className="sm:col-span-2">
                    <FieldLabel htmlFor="create-book-description">Description</FieldLabel>
                    <Textarea
                      {...field}
                      id="create-book-description"
                      rows={3}
                      placeholder={`Up to ${BOOK_LIMITS.DESCRIPTION_MAX} characters`}
                      disabled={isPending}
                      aria-invalid={fieldState.invalid}
                      className="max-h-60"
                    />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
            </div>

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
                Add book
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateBookDialog;
