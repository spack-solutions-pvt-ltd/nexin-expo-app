import { useEffect, useState } from 'react';

import { getErrorMessage, isApiError, statusOf } from '@/core/api';
import { useAction } from '@/core/request';
import { haptics } from '@/shared/utils/haptics';
import { toast } from '@/shared/utils/toast';

import { OTP_ERROR_COPY, OTP_RESEND_SECONDS } from '../constants/auth.constants';

type OtpFailure = 'wrong-code' | 'too-many' | 'unreachable' | 'other';

const failureOf = (error: unknown): OtpFailure => {
  const status = statusOf(error);
  if (status === 429) return 'too-many';
  if (
    status === 408 ||
    (isApiError(error) && (error.kind === 'network' || error.kind === 'timeout'))
  )
    return 'unreachable';
  if (status !== undefined && status >= 400 && status < 500) return 'wrong-code';
  return 'other';
};

const FAILURE_COPY = {
  'too-many': OTP_ERROR_COPY.tooMany,
  unreachable: OTP_ERROR_COPY.unreachable,
  other: OTP_ERROR_COPY.failed,
} as const;

const useCountdown = (seconds: number) => {
  const [endsAt, setEndsAt] = useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = useState(() => Date.now());
  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (remaining === 0) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [remaining]);

  return {
    remaining,
    restart: () => {
      const start = Date.now();
      setNow(start);
      setEndsAt(start + seconds * 1000);
    },
  };
};

type OtpCodeOptions = {
  length: number;
  verify: (otp: string) => Promise<void>;
  resend: () => Promise<void>;
  resentMessage: string;
  onWrongCode?: () => void;
};

export const useOtpCode = ({
  length,
  verify: verifyCode,
  resend: resendCode,
  resentMessage,
  onWrongCode,
}: OtpCodeOptions) => {
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(false);
  const verify = useAction(verifyCode);
  const resend = useAction(resendCode);
  const countdown = useCountdown(OTP_RESEND_SECONDS);

  const submit = async (otp: string) => {
    if (otp.length !== length || verify.isPending) return;

    try {
      await verify.run(otp);
      haptics.success();
    } catch (error) {
      haptics.warning();
      const failure = failureOf(error);
      if (failure !== 'wrong-code') {
        // Not the code's fault: keep the digits so Verify can be tapped again.
        toast.error(FAILURE_COPY[failure]);
        return;
      }
      setCode('');
      setWrong(true);
      onWrongCode?.();
      toast.error(OTP_ERROR_COPY.invalid);
    }
  };

  const resendNow = async () => {
    if (resend.isPending) return;

    try {
      await resend.run();
      countdown.restart();
      setCode('');
      setWrong(false);
      toast.success(resentMessage);
    } catch (error) {
      const failure = failureOf(error);
      // A 4xx on resend carries the server's reason (unknown number, blocked account).
      toast.error(failure === 'wrong-code' ? getErrorMessage(error) : FAILURE_COPY[failure]);
    }
  };

  return {
    code,
    changeCode: (next: string) => {
      setWrong(false);
      setCode(next);
    },
    wrong,
    length,
    complete: code.length === length,
    verifying: verify.isPending,
    submit: (otp = code) => void submit(otp),
    resendIn: countdown.remaining,
    resending: resend.isPending,
    resend: () => void resendNow(),
  };
};

export type OtpCode = ReturnType<typeof useOtpCode>;
