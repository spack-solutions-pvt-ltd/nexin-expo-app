// Not pure: opens the share sheet via expo-sharing, loaded on demand for older dev builds.
import { log } from '@/core/log';

export type ShareResult = 'shared' | 'unavailable';

export async function sharePdf(uri: string, title: string): Promise<ShareResult> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Sharing = require('expo-sharing') as typeof import('expo-sharing');
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      UTI: 'com.adobe.pdf',
      dialogTitle: title,
    });
    return 'shared';
  } catch (error) {
    log.warn('could not open the share sheet', { error: String(error) });
    return 'unavailable';
  }
}
