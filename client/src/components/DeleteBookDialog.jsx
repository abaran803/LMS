import { cloneElement, useId, useState } from 'react';
import { toast } from 'sonner';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@core/ui/alert-dialog.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@core/ui/tooltip.jsx';
import { useDeleteBook } from '@hooks/useDeleteBook.js';
import ApiError from '@services/ApiError.js';

const UNAVAILABLE_HINT = "A book that's lent out or reserved can't be deleted until it's back";

/**
 * A "Delete book?" confirmation opened by `children` (the trigger: a button). On success it
 * toasts "“<title>” deleted" and calls `onDeleted` (e.g. to leave the book's page). An
 * unavailable book (lent out or reserved, which the server refuses) gets the trigger disabled,
 * with the reason in a tooltip. The dialog stays open, with a spinner, while the request runs
 * and can't be closed meanwhile; an error closes it and toasts the message.
 */
const DeleteBookDialog = ({ book, children, onDeleted }) => {
  const [open, setOpen] = useState(false);
  const hintId = useId();
  const { mutate: deleteBook, isPending } = useDeleteBook();

  const handleOpenChange = (nextOpen) => {
    if (!isPending) setOpen(nextOpen);
  };

  // A 404 or 409 also refetches the book, so the page shows "Book not found" or "Unavailable"
  // (see `useDeleteBook`).
  const handleError = (error) => {
    setOpen(false);
    toast.error(ApiError.from(error).message);
  };

  const onConfirm = (event) => {
    // Keep the dialog open until the request settles; `AlertDialogAction` closes it by default.
    event.preventDefault();
    deleteBook(book.id, {
      onSuccess: () => {
        setOpen(false);
        toast.success(`“${book.title}” deleted`);
        onDeleted?.();
      },
      onError: handleError,
    });
  };

  if (!book.isAvailable) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A disabled button gets no pointer events, so the wrapper carries the tooltip. */}
          <span tabIndex={0} className="inline-flex rounded-md">
            {cloneElement(children, { disabled: true, 'aria-describedby': hintId })}
          </span>
        </TooltipTrigger>
        <TooltipContent id={hintId}>{UNAVAILABLE_HINT}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">Delete “{book.title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            It disappears from the catalogue and can no longer be borrowed or reserved. Its ISBN can
            be used by a new book.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner />}
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteBookDialog;
