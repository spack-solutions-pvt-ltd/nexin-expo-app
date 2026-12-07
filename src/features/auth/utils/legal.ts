import * as WebBrowser from 'expo-web-browser';

import { log } from '@/core/log';
import { toast } from '@/shared/utils/toast';

export const LEGAL_BROWSER_OPTIONS = { createTask: false } as const;

// Android: keep the tab in the app's task, so closing it comes back here and not to the
// launcher (or Expo Go's home).
const open = (url: string) => WebBrowser.openBrowserAsync(url, LEGAL_BROWSER_OPTIONS);

// Not pure: opens the in-app browser and shows a toast when the link is missing or fails.
export const openLegal = async (url: string | null) => {
  if (!url) {
    toast.error('Link not available');
    return;
  }

  try {
    await open(url);
  } catch (first) {
    // iOS keeps a session that never opened (or never closed) as "already being presented":
    // close it and try once more instead of failing every tap from then on.
    log.warn('legal link failed, retrying', { error: String(first) });
    try {
      await WebBrowser.dismissBrowser();
      await open(url);
    } catch (error) {
      log.warn('could not open legal link', { error: String(error) });
      toast.error('Unable to open link');
    }
  }
};
