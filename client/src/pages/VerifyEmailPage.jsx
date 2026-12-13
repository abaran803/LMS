import { Navigate, useSearchParams } from 'react-router';

import CheckInboxCard from '@components/CheckInboxCard.jsx';
import EmailLinkVerification from '@components/EmailLinkVerification.jsx';
import { ROUTES } from '@constants/routes.js';
import { useCurrentUser } from '@hooks/useCurrentUser.js';

// /verify-email, open to everyone. With `?token=…` (the emailed link) it verifies the email,
// signed in or not. Without one it is the "Check your inbox" page of a signed-in, unverified user;
// anyone else is sent on (signed out → login, verified → home).
const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const user = useCurrentUser();

  if (token) return <EmailLinkVerification key={token} token={token} />;
  if (!user) return <Navigate to={ROUTES.LOGIN} replace />;
  if (user.emailVerifiedAt) return <Navigate to={ROUTES.HOME} replace />;
  return <CheckInboxCard user={user} />;
};

export default VerifyEmailPage;
