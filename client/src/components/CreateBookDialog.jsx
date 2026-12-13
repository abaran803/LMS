import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon } from 'lucide-react';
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
import { applyServerErrors } from '@helpers/form.js';
import { useCreateBook } from '@hooks/useCreateBook.js';
import { createBookSchema } from '@schemas/bookSchemas.js';
import ApiError from '@services/ApiError.js';
import { EMPTY_BOOK_VALUES } from '@utils/book.js';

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
    defaultValues: EMPTY_BOOK_VALUES,
  });
  const serverError = form.formState.errors.root?.server;

  // Closing (Cancel, ×, Escape, outside click) throws the input away. Not while it is sending.
  const handleOpenChange = (nextOpen) => {
    if (isPending) return;
    if (!nextOpen) form.reset(EMPTY_BOOK_VALUES);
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
        form.reset(EMPTY_BOOK_VALUES);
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
            <BookFormFields control={form.control} idPrefix="create-book" disabled={isPending} />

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
