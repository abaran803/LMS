import { useState } from 'react';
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
import { useCancelReservation } from '@hooks/useCancelReservation.js';
import ApiError from '@services/ApiError.js';

/**
 * A "Cancel your reservation of “<title>”?" confirmation opened by `children` (the trigger: a
 * button). On success it toasts "Cancelled your reservation of “<title>”.". The dialog stays open,
 * with a spinner, while the request runs and can't be closed meanwhile; an error closes it and
 * toasts the message.
 */
const CancelReservationDialog = ({ reservation, children }) => {
  const [open, setOpen] = useState(false);
  const { mutate: cancelReservation, isPending } = useCancelReservation();
  const { title } = reservation.book;

  const handleOpenChange = (nextOpen) => {
    if (!isPending) setOpen(nextOpen);
  };

  const onConfirm = (event) => {
    // Keep the dialog open until the request settles; `AlertDialogAction` closes it by default.
    event.preventDefault();
    cancelReservation(reservation.id, {
      onSuccess: () => {
        setOpen(false);
        toast.success(`Cancelled your reservation of “${title}”.`);
      },
      onError: (error) => {
        setOpen(false);
        toast.error(ApiError.from(error).message);
      },
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>{children}</AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="break-words">
            Cancel your reservation of “{title}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The book goes back on the shelf, and anyone can borrow or reserve it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Keep it</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner />}
            Cancel reservation
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default CancelReservationDialog;
