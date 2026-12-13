import { MailIcon } from 'lucide-react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';

import ResendVerificationButton from '@components/ResendVerificationButton.jsx';
import { ROUTES } from '@constants/routes.js';
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useLogout } from '@hooks/useLogout.js';
import { useRefreshSession } from '@hooks/useRefreshSession.js';
import { formatDateTime, formatRelative } from '@utils/date.js';

// The "Check your inbox" card on /verify-email, for a signed-in user whose email isn't verified.
// The server lets an unverified account's token reach only GET /users/me, so the app stays closed
// until the email is verified; "I've verified, continue" checks again after the link was opened
// elsewhere (another tab or device).
const CheckInboxCard = ({ user }) => {
  const navigate = useNavigate();
  const signOut = useLogout();
  const { mutateAsync: refresh, isPending } = useRefreshSession();
  const deadline = user.emailVerification?.deadline;

  // `mutateAsync`, not `mutate` with callbacks: once verified, the session update unmounts this
  // card (the page redirects into the app), and `mutate`'s own callbacks would then not run.
  const onContinue = async () => {
    try {
      const freshUser = await refresh();
      if (freshUser.emailVerifiedAt) {
        toast.success('Email verified. Welcome to Folio!');
      } else {
        toast.info('Your email isn’t verified yet. Open the link in the email we sent you.');
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  // Navigate first, as `SignOutButton` does.
  const onSignOut = () => {
    navigate(ROUTES.LOGIN, { replace: true });
    signOut();
    toast.success('Signed out');
  };

  return (
    <div className="space-y-4">
      <div className="space-y-6 rounded-xl border bg-card p-6 text-card-foreground shadow-xs">
        <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <MailIcon className="size-5.5" aria-hidden="true" />
        </span>

        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">Check your inbox</h1>
          <p className="text-muted-foreground">
            We sent a verification link to{' '}
            <strong className="font-medium text-foreground">{user.email}</strong>. Open it to start
            using Folio.
          </p>
          {deadline && (
            <p className="text-muted-foreground">
              Verify by {formatDateTime(deadline)} ({formatRelative(deadline)}), or you won’t be
              able to sign in until you do.
            </p>
          )}
        </div>

        <Button className="w-full" disabled={isPending} onClick={onContinue}>
          {isPending && <Spinner />}
          I’ve verified, continue
        </Button>

        <p className="text-center text-muted-foreground">
          No email? Check your spam folder, or{' '}
          <ResendVerificationButton
            email={user.email}
            variant="link"
            className="h-auto p-0 font-medium"
          >
            resend the link
          </ResendVerificationButton>
        </p>
      </div>

      <p className="text-center text-muted-foreground">
        Wrong account?{' '}
        <Button variant="link" className="h-auto p-0 font-medium" onClick={onSignOut}>
          Sign out
        </Button>
      </p>
    </div>
  );
};

export default CheckInboxCard;
