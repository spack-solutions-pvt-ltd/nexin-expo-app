import * as WebBrowser from 'expo-web-browser';

import { openLegal } from '@/features/auth/utils/legal';
import { toast } from '@/shared/utils/toast';

jest.mock('@/core/log');
jest.mock('@/shared/utils/toast', () => ({ toast: { error: jest.fn() } }));
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(async () => ({})),
  dismissBrowser: jest.fn(async () => ({})),
}));

const openBrowser = jest.mocked(WebBrowser.openBrowserAsync);
const url = 'https://brand.example/terms';

describe('openLegal', () => {
  beforeEach(() => jest.clearAllMocks());

  it('a stuck browser session is closed and the link opened again', async () => {
    openBrowser.mockRejectedValueOnce(new Error('Another WebBrowser is already being presented.'));

    await openLegal(url);

    expect(WebBrowser.dismissBrowser).toHaveBeenCalled();
    expect(openBrowser).toHaveBeenCalledTimes(2);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it('shows a toast when the retry fails too', async () => {
    openBrowser.mockRejectedValueOnce(new Error('nope')).mockRejectedValueOnce(new Error('nope'));

    await openLegal(url);

    expect(toast.error).toHaveBeenCalledWith('Unable to open link');
  });
});
