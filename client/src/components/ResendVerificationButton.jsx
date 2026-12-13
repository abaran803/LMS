import { toast } from 'sonner';

import { RESEND_LINK_COOLDOWN_SECONDS } from '@constants/auth.js';
import { Button } from '@core/ui/button.jsx';
import { Spinner } from '@core/ui/spinner.jsx';
import { useCooldown } from '@hooks/useCooldown.js';
import { useResendVerification } from '@hooks/useResendVerification.js';

/**
 * Sends a new verification link to `email`. After a send it toasts and stays disabled for the
 * server's one-minute cooldown, counting down ("Resend in 42s"). Takes `Button`'s `variant`,
 * `size` and `className`; `children` is the label.
 */
const ResendVerificationButton = ({ email, children = 'Resend link', ...buttonProps }) => {
  const { mutate: resend, isPending } = useResendVerification();
  const { secondsLeft, start } = useCooldown(RESEND_LINK_COOLDOWN_SECONDS);

  // The server answers the same whether or not it sent a link, so the toast can't say more.
  const onClick = () =>
    resend(
      { email },
      {
        onSuccess: () => {
          start();
          toast.success(`If ${email} still needs verifying, a new link is on its way.`);
        },
        onError: (error) => toast.error(error.message),
      },
    );

  return (
    <Button
      type="button"
      {...buttonProps}
      disabled={isPending || secondsLeft > 0}
      onClick={onClick}
    >
      {isPending && <Spinner />}
      {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : children}
    </Button>
  );
};

export default ResendVerificationButton;
