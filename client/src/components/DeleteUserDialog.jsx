import { useState } from 'react';
import { Trash2Icon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import { ROUTES } from '@constants/routes.js';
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
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@core/ui/tooltip.jsx';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { useDeleteUser } from '@hooks/useDeleteUser.js';
import ApiError from '@services/ApiError.js';

const SELF_HINT = "You can't delete your own account";

/**
 * The "Delete" button on an admin's user details page and the confirmation it opens. On success
 * it goes back to the user list and toasts "<name> deleted". On your own account the button is
 * disabled with a tooltip (the server refuses it). The dialog stays open, with a spinner, while
 * the request runs and can't be closed meanwhile.
 */
const DeleteUserDialog = ({ user }) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const currentUser = useCurrentUser();
  const isSelf = currentUser?.id === user.id;
  const { mutate: deleteUser, isPending } = useDeleteUser();

  const handleOpenChange = (nextOpen) => {
    if (!isPending) setOpen(nextOpen);
  };

  // A 404 (deleted meanwhile) also turns the page into "User not found" (see `useDeleteUser`).
  const handleError = (error) => {
    setOpen(false);
    toast.error(ApiError.from(error).message);
  };

  const onConfirm = (event) => {
    // Keep the dialog open until the request settles; `AlertDialogAction` closes it by default.
    event.preventDefault();
    deleteUser(user.id, {
      onSuccess: () => {
        navigate(ROUTES.ADMIN_USERS, { replace: true });
        toast.success(`${user.name} deleted`);
      },
      onError: handleError,
    });
  };

  if (isSelf) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {/* A disabled button gets no pointer events, so the wrapper carries the tooltip. */}
          <span tabIndex={0} className="inline-flex rounded-md">
            <Button variant="destructive" disabled aria-describedby="delete-user-self-hint">
              <Trash2Icon />
              Delete
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent id="delete-user-self-hint">{SELF_HINT}</TooltipContent>
      </Tooltip>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <Trash2Icon />
          Delete
        </Button>
      </AlertDialogTrigger>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {user.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            They will no longer be able to sign in, and they disappear from the user list.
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

export default DeleteUserDialog;
