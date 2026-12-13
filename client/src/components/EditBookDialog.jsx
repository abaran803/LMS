import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import BookFormFields from '@components/BookFormFields.jsx';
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
import { FieldGroup } from '@core/ui/field.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { applyServerErrors, pickDirtyValues } from '@helpers/form.js';
import { useUpdateBook } from '@hooks/useUpdateBook.js';
import { updateBookSchema } from '@schemas/bookSchemas.js';
import ApiError from '@services/ApiError.js';
import { toBookFormValues } from '@utils/book.js';

// The form itself. It mounts each time the dialog opens, so it starts from the book as shown
// then, and a table of books doesn't keep one idle form per row.
const EditBookForm = ({ book, updateBook, isPending, onSaved }) => {
  const form = useForm({
    resolver: zodResolver(updateBookSchema),
    mode: 'onTouched',
    defaultValues: toBookFormValues(book),
  });
  const { isDirty, dirtyFields } = form.formState;
  const serverError = form.formState.errors.root?.server;

  // An ISBN another book has is a 409 `CONFLICT`, so it goes on the ISBN field; anything else
  // (422 details, a 404 for a book deleted meanwhile, network) is handled as on every form.
  const handleError = (error) => {
    const apiError = ApiError.from(error);
    if (apiError.code === ERROR_CODES.CONFLICT) {
      form.setError('isbn', { type: 'server', message: apiError.message }, { shouldFocus: true });
      return;
    }
    applyServerErrors(form, apiError);
  };

  const onSubmit = (values) =>
    updateBook(
      { bookId: book.id, body: pickDirtyValues(values, dirtyFields) },
      {
        onSuccess: (updatedBook) => {
          onSaved();
          toast.success(`“${updatedBook.title}” updated`);
        },
        onError: handleError,
      },
    );

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
      <FieldGroup>
        <BookFormFields control={form.control} idPrefix="edit-book" disabled={isPending} />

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
  );
};

/**
 * An "Edit book" dialog opened by `children` (the trigger: a button). The same fields as adding
 * a book, filled from `book`. Save sends only what changed and stays disabled until something
 * has. On success the dialog closes, the book's page and the lists update, and a toast shows.
 */
const EditBookDialog = ({ book, children }) => {
  const [open, setOpen] = useState(false);
  const { mutate: updateBook, isPending } = useUpdateBook();

  // Closing (Cancel, ×, Escape, outside click) throws the input away. Not while it is sending.
  const handleOpenChange = (nextOpen) => {
    if (isPending) return;
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Edit book</DialogTitle>
          <DialogDescription>
            Borrowing and reservations change availability, so it can&apos;t be set here.
          </DialogDescription>
        </DialogHeader>

        <EditBookForm
          book={book}
          updateBook={updateBook}
          isPending={isPending}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
};

export default EditBookDialog;
