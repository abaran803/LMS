import { CircleCheckIcon, LinkIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router';

import ResendVerificationButton from '@components/ResendVerificationButton.jsx';
import { ERROR_CODES } from '@constants/errorCodes.js';
import { ROUTES } from '@constants/routes.js';
import ErrorState from '@core/ErrorState.jsx';
import { Button } from '@core/ui/button.jsx';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@core/ui/empty.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useCurrentUser } from '@hooks/useCurrentUser.js';
import { useVerifyEmail } from '@hooks/useVerifyEmail.js';

// A used, expired or wrong token (400), or one that isn't even token-shaped (422).
const BAD_LINK_CODES = new Set([ERROR_CODES.ACCOUNT_TOKEN_INVALID, ERROR_CODES.VALIDATION_ERROR]);

const CARD_CLASS = 'rounded-xl border bg-card p-6 text-card-foreground shadow-xs';

// What to offer once the email is verified, from the session as it is now.
const SuccessAction = ({ user }) => {
  if (!user) {
    return (
      <>
        <p className="text-muted-foreground">Sign in to start using Folio.</p>
        <Button asChild className="w-full">
          <Link to={ROUTES.LOGIN} replace>
            Sign in
          </Link>
        </Button>
      </>
    );
  }
  if (!user.emailVerifiedAt) {
    // The link was for another account, or refreshing this session failed.
    return (
      <>
        <p className="text-muted-foreground">
          You’re signed in as <strong className="font-medium text-foreground">{user.email}</strong>,
          which still needs verifying.
        </p>
        <Button asChild className="w-full">
          <Link to={ROUTES.VERIFY_EMAIL} replace>
            Continue
          </Link>
        </Button>
      </>
    );
  }
  return (
    <>
      <p className="text-muted-foreground">Your account is ready.</p>
      <Button asChild className="w-full">
        <Link to={ROUTES.BOOKS} replace>
          Continue to Folio
        </Link>
      </Button>
    </>
  );
};

// What to offer when the link doesn't work: a new link for a signed-in, unverified user; else
// sign in (if the grace period is over, the sign-in page offers a new link).
const BadLinkAction = ({ user }) => {
  if (user && !user.emailVerifiedAt) {
    return <ResendVerificationButton email={user.email}>Send a new link</ResendVerificationButton>;
  }
  return (
    <Button asChild>
      <Link to={user ? ROUTES.BOOKS : ROUTES.LOGIN} replace>
        {user ? 'Continue to Folio' : 'Sign in'}
      </Link>
    </Button>
  );
};

/**
 * /verify-email?token=…, opened from the emailed link. Sends the token as soon as it mounts (once:
 * the token works one time only, so StrictMode's second effect run must not send it again), then
 * shows the result. Give it `key={token}`.
 */
const EmailLinkVerification = ({ token }) => {
  const user = useCurrentUser();
  const { mutate: verify, isSuccess, isError, error } = useVerifyEmail();
  const hasSentRef = useRef(false);

  useEffect(() => {
    if (hasSentRef.current) return;
    hasSentRef.current = true;
    verify({ token });
  }, [token, verify]);

  if (isSuccess) {
    return (
      <div className={`${CARD_CLASS} space-y-6`}>
        <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <CircleCheckIcon className="size-5.5" aria-hidden="true" />
        </span>
        <div className="space-y-4">
          <h1 className="text-2xl font-semibold">Email verified</h1>
          <SuccessAction user={user} />
        </div>
      </div>
    );
  }

  if (isError && BAD_LINK_CODES.has(error.code)) {
    return (
      <div className={CARD_CLASS}>
        <Empty className="p-0">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-destructive-soft text-destructive">
              <LinkIcon />
            </EmptyMedia>
            <EmptyTitle>This link doesn’t work</EmptyTitle>
            <EmptyDescription>
              It may have been used already, replaced by a newer link, or expired (links last 24
              hours).
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <BadLinkAction user={user} />
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={CARD_CLASS}>
        <ErrorState
          title="Couldn’t verify your email"
          error={error}
          onRetry={() => verify({ token })}
          className="p-0"
        />
      </div>
    );
  }

  return (
    <div className={`${CARD_CLASS} flex items-center gap-3`} role="status">
      <Spinner className="size-5 text-muted-foreground" />
      <span>Verifying your email…</span>
    </div>
  );
};

export default EmailLinkVerification;
