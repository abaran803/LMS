import { useMutation } from '@tanstack/react-query';

import { resendVerification } from '@services/authService.js';

/**
 * Asks for a new verification link for an email. Nothing app-wide changes (the server answers the
 * same whether or not it sent one), so toasts and the cooldown are left to the caller.
 */
export const useResendVerification = () => useMutation({ mutationFn: resendVerification });
