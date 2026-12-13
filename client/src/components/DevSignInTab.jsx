import { WrenchIcon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import config from '@config/index.js';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@core/ui/dropdown-menu.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { useDevSignIn } from '@hooks/useDevSignIn.js';
import { useLogout } from '@hooks/useLogout.js';

// Dev only (mounted by `RootLayout` when `config.devAccounts` has entries): a floating tab in
// the bottom-left corner that signs in as a seeded admin or user with one click, switches
// between them, or signs out. It signs in for real, so every API call works.
const DevSignInTab = () => {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const signOut = useLogout();
  const { mutate: devSignIn, isPending } = useDevSignIn();

  const onSignIn = (account) =>
    devSignIn(account, {
      onSuccess: () => toast.success(`Dev: signed in as ${account.accountType}`),
      onError: (error) => toast.error(`Dev sign-in failed: ${error.message}`),
    });

  const onSignOut = () => {
    // Navigate first, as `SignOutButton` does, so the login page has no `state.from`.
    navigate(ROUTES.LOGIN, { replace: true });
    signOut();
  };

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="border-dashed border-warning bg-warning-soft text-warning shadow-md hover:bg-warning-soft"
          >
            {isPending ? <Spinner /> : <WrenchIcon />}
            Dev{user ? ` · ${user.accountType}` : ''}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start" className="w-60">
          <DropdownMenuLabel className="truncate">
            {user ? user.email : 'Not signed in'}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {config.devAccounts.map((account) => (
            <DropdownMenuItem
              key={account.accountType}
              disabled={isPending || user?.email === account.email}
              onSelect={() => onSignIn(account)}
            >
              Sign in as {account.accountType}
            </DropdownMenuItem>
          ))}
          {user && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onSignOut}>Sign out</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default DevSignInTab;
