import { useMutation } from '@tanstack/react-query';

import { forgotPassword } from '@services/authService.js';

/**
 * Asks for a password reset link for an email. Nothing app-wide changes (the server answers the
 * same whether or not it sent one), so what to show next is left to the caller.
 */
export const useForgotPassword = () => useMutation({ mutationFn: forgotPassword });
