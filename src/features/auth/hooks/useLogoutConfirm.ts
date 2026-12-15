import { useState } from 'react';

import { useAuth } from './useAuth';
import { LOGOUT_DIALOG_EXIT_MS } from '../constants/auth.constants';

export const useLogoutConfirm = () => {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const confirm = () => {
    if (leaving) return;

    setLeaving(true);
    setOpen(false);
    // logout never rejects: the phone is cleared first and a server failure is only logged.
    setTimeout(() => void logout(), LOGOUT_DIALOG_EXIT_MS);
  };

  return {
    open,
    leaving,
    ask: () => setOpen(true),
    cancel: () => setOpen(false),
    confirm,
  };
};
