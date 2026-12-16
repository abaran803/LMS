import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@core/ui/alert-dialog.jsx';
import { Button } from '@core/ui/button.jsx';
import { formatRupees } from '@utils/loan.js';

/**
 * The "Pay Rs <total>" button on `/history`. Online payment doesn't exist yet (the payment module
 * comes later), so it only opens a "Payment is coming soon" `AlertDialog` with an OK button.
 * TODO: send the payment once the payment module exists.
 */
const PayFinesDialog = ({ total }) => (
  <AlertDialog>
    <AlertDialogTrigger asChild>
      <Button size="lg">Pay {formatRupees(total)}</Button>
    </AlertDialogTrigger>

    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Payment is coming soon</AlertDialogTitle>
        <AlertDialogDescription>
          Paying fines online isn’t available yet. It will be added soon. Until then, your{' '}
          {formatRupees(total)} in unpaid fines stays on your account.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogAction>OK</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export default PayFinesDialog;
