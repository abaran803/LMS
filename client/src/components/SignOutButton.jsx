import { LogOutIcon } from 'lucide-react';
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
import { Tooltip, TooltipContent, TooltipTrigger } from '@core/ui/tooltip.jsx';
import { useLogout } from '@hooks/useLogout.js';

// Icon button that asks for confirmation, then signs out and opens the login page.
const SignOutButton = ({ className }) => {
  const navigate = useNavigate();
  const signOut = useLogout();

  const onConfirm = () => {
    // Navigate first: once signed out, `RequireAuth` would send the user to login with
    // `state.from` set, and the next person to sign in would land on this user's page.
    navigate(ROUTES.LOGIN, { replace: true });
    signOut();
    toast.success('Signed out');
  };

  return (
    <AlertDialog>
      <Tooltip>
        <TooltipTrigger asChild>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Sign out" className={className}>
              <LogOutIcon />
            </Button>
          </AlertDialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="top">Sign out</TooltipContent>
      </Tooltip>

      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out?</AlertDialogTitle>
          <AlertDialogDescription>
            You will need to sign in again to use your library account on this device.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>Sign out</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default SignOutButton;
