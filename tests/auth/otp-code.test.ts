import { act, renderHook } from '@testing-library/react-native';

import { apiError } from '@/core/api';
import { OTP_ERROR_COPY } from '@/features/auth/constants/auth.constants';
import { useOtpCode } from '@/features/auth/hooks/useOtpCode';
import { toast } from '@/shared/utils/toast';

jest.mock('@/core/log');

async function setup(verifyError: unknown, resendError?: unknown) {
  const onWrongCode = jest.fn();
  const hook = await renderHook(() =>
    useOtpCode({
      length: 4,
      verify: jest.fn().mockRejectedValue(verifyError),
      resend: resendError ? jest.fn().mockRejectedValue(resendError) : jest.fn(),
      resentMessage: 'sent',
      onWrongCode,
    }),
  );
  await act(async () => hook.result.current.changeCode('1234'));
  return { ...hook, onWrongCode };
}

async function submit(result: { current: { submit: () => void } }) {
  await act(async () => {
    result.current.submit();
    await new Promise(r => setTimeout(r, 0));
  });
}

describe('OTP failures', () => {
  beforeEach(() => jest.mocked(toast.error).mockClear());

  it('a wrong code clears the boxes and says the OTP is invalid', async () => {
    const { result, onWrongCode } = await setup(apiError('Unauthorized', 'http', 401));
    await submit(result);
    expect(toast.error).toHaveBeenCalledWith(OTP_ERROR_COPY.invalid);
    expect(result.current.code).toBe('');
    expect(result.current.wrong).toBe(true);
    expect(onWrongCode).toHaveBeenCalled();
  });

  it.each([
    ['429', apiError('Too many', 'http', 429), OTP_ERROR_COPY.tooMany],
    ['network', apiError('Network Error', 'network'), OTP_ERROR_COPY.unreachable],
    ['timeout', apiError('timeout of 20000ms exceeded', 'timeout'), OTP_ERROR_COPY.unreachable],
    ['408', apiError('Request Timeout', 'http', 408), OTP_ERROR_COPY.unreachable],
    ['500', apiError('Internal error at db.js:42', 'http', 500), OTP_ERROR_COPY.failed],
  ])('%s keeps the digits and shows friendly copy', async (_name, error, message) => {
    const { result, onWrongCode } = await setup(error);
    await submit(result);
    expect(toast.error).toHaveBeenCalledWith(message);
    expect(result.current.code).toBe('1234');
    expect(result.current.wrong).toBe(false);
    expect(onWrongCode).not.toHaveBeenCalled();
  });

  it.each([
    [
      'a 4xx shows the server reason',
      apiError('Number not registered', 'http', 404),
      'Number not registered',
    ],
    ['429 says to wait', apiError('Too many', 'http', 429), OTP_ERROR_COPY.tooMany],
    [
      'a network error says to check the connection',
      apiError('Network Error', 'network'),
      OTP_ERROR_COPY.unreachable,
    ],
  ])('resend: %s', async (_name, error, message) => {
    const { result } = await setup(apiError('x', 'http', 401), error);
    await act(async () => {
      result.current.resend();
      await new Promise(r => setTimeout(r, 0));
    });
    expect(toast.error).toHaveBeenCalledWith(message);
  });
});
