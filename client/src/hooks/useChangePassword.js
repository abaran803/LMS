import { useMutation } from '@tanstack/react-query';

import { changePassword } from '@services/authService.js';

/**
 * Changes the signed-in user's password. Nothing app-wide changes on success (this session and
 * its tokens stay), so toasts, form reset and form errors are left to the caller.
 */
export const useChangePassword = () => useMutation({ mutationFn: changePassword });
