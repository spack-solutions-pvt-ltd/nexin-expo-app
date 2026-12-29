import { z } from 'zod';

import { log } from '@/core/log';
import { checkPermission } from '@/core/permissions';
import { KV_KEYS, kv } from '@/core/storage';

import { ONBOARDING_DONE_VALUE, SETUP_STEPS } from '../constants/auth.constants';
import type { SetupStep, User } from '../types/auth.types';

// Not pure: reads storage and permissions.

export function isOnboardingDone(): boolean {
  return kv.getString(KV_KEYS.firstLogin) === ONBOARDING_DONE_VALUE;
}

export function markOnboardingDone(): void {
  kv.setString(KV_KEYS.firstLogin, ONBOARDING_DONE_VALUE);
}

const SetupProgressSchema = z.record(z.string(), z.enum(SETUP_STEPS));
type SetupProgress = z.infer<typeof SetupProgressSchema>;

function readSetupProgress(): SetupProgress {
  const parsed = SetupProgressSchema.safeParse(kv.getJSON<unknown>(KV_KEYS.setupProgress));
  return parsed.success ? parsed.data : {};
}

// A saved step wins over isFirstLogin, which may stay true (OPEN_QUESTIONS #14).
export function setupStepFor(user: Pick<User, 'id' | 'isFirstLogin'>): SetupStep {
  const saved = readSetupProgress()[user.id];
  if (saved) return saved;
  // Earlier builds kept one finished user id under setup_done_for.
  if (kv.getString(KV_KEYS.setupDoneFor) === user.id) return 'done';
  return user.isFirstLogin ? 'profile' : 'done';
}

// Keyed by user id, so two accounts on one phone keep their own progress.
export function saveSetupStep(userId: string, step: SetupStep): void {
  kv.setJSON(KV_KEYS.setupProgress, { ...readSetupProgress(), [userId]: step });
}

export async function setupPermissionsGranted(): Promise<boolean> {
  try {
    const [location, notifications] = await Promise.all([
      checkPermission('location'),
      checkPermission('notifications'),
    ]);
    return location === 'granted' && notifications === 'granted';
  } catch (error) {
    log.warn('permission check failed; showing the Permissions step', { error: String(error) });
    return false;
  }
}
