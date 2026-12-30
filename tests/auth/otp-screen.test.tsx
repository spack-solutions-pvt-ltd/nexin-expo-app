import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AxiosError, AxiosHeaders } from 'axios';

import { sessionStore } from '@/core/session';
import { OtpScreen } from '@/features/auth';
import { authApi } from '@/features/auth/api/auth.api';
import { toast } from '@/shared/utils/toast';

import { renderWithApp } from '../helpers/render';

jest.mock('@/core/log');
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useFocusEffect: (effect: () => void | (() => void)) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/features/auth/api/auth.api', () => {
  const actual = jest.requireActual('@/features/auth/api/auth.api');
  return {
    ...actual,
    authApi: {
      ...actual.authApi,
      verifyOtp: jest.fn(),
    },
  };
});

const { verifyOtp } = authApi;

function unauthorized() {
  const headers = new AxiosHeaders();
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', { headers }, undefined, {
    status: 401,
    statusText: 'Unauthorized',
    headers: {},
    config: { headers },
    data: {},
  });
}

describe('OtpScreen', () => {
  beforeEach(() => jest.mocked(verifyOtp).mockReset());

  it('a wrong code is tried twice, then shows the error, clears the boxes and keeps the user signed out', async () => {
    jest.mocked(verifyOtp).mockRejectedValue(unauthorized());
    await renderWithApp(<OtpScreen type="phone" value="9876543210" />);

    const input = screen.getByLabelText('Verification code, 4 digits');
    await fireEvent.changeText(input, '1234');

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Invalid OTP. Please try again.'));
    expect(verifyOtp).toHaveBeenCalledTimes(2);
    expect(verifyOtp).toHaveBeenCalledWith('1234');
    expect(input.props.value).toBe('');
    expect(sessionStore.getState().mode).toBe('none');
  });

  it('signs in when the retry accepts a code the first try rejected', async () => {
    jest.mocked(verifyOtp).mockRejectedValueOnce(unauthorized()).mockResolvedValueOnce({
      accessToken: 'access',
      refreshToken: 'refresh',
    });
    await renderWithApp(<OtpScreen type="phone" value="9876543210" />);

    await fireEvent.changeText(screen.getByLabelText('Verification code, 4 digits'), '1234');

    await waitFor(() => expect(sessionStore.getState().mode).toBe('consumer'));
    expect(verifyOtp).toHaveBeenCalledTimes(2);
  });
});
