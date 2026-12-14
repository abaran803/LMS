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
import { useReturnLoan } from '@hooks/useReturnLoan.js';
import ApiError from '@services/ApiError.js';
import { getLoanStatus, pluralizeDays } from '@utils/loan.js';

/**
 * A "Return “<title>”?" confirmation opened by `children` (the trigger: a button). An overdue
 * loan warns about the fine it will cost. On success it toasts "Returned “<title>”.", or, when
 * the server charged a fine, a warning toast with its amount. The dialog stays open, with a
 * spinner, while the request runs and can't be closed meanwhile; an error closes it and toasts
 * the message.
 */
const ReturnLoanDialog = ({ loan, children }) => {
  const [open, setOpen] = useState(false);
  const { mutate: returnLoan, isPending } = useReturnLoan();
  const { title } = loan.book;
  const { isOverdue, daysOverdue, fineSoFar } = getLoanStatus(loan);

  const handleOpenChange = (nextOpen) => {
    if (!isPending) setOpen(nextOpen);
  };

  const onConfirm = (event) => {
    // Keep the dialog open until the request settles; `AlertDialogAction` closes it by default.
    event.preventDefault();
    returnLoan(loan.id, {
      onSuccess: ({ fine }) => {
        setOpen(false);
        if (fine) toast.warning(`Returned “${title}” late. A fine of Rs ${fine.amount} was added.`);
        else toast.success(`Returned “${title}”.`);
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
          <AlertDialogTitle className="break-words">Return “{title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {isOverdue
              ? `It’s ${pluralizeDays(daysOverdue)} overdue, so a fine of about Rs ${fineSoFar} will be added to your account.`
              : 'The loan ends and the book goes back on the shelf for others to borrow.'}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={isPending} onClick={onConfirm}>
            {isPending && <Spinner />}
            Return
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default ReturnLoanDialog;
