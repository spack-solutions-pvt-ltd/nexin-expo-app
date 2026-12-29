import type { SessionMode } from '@/core/session';

import type { GuardDecision, RouteGroup, SetupStep, StartRoute, User } from '../types/auth.types';

// Null means not known yet.
export function resolveStartRoute(input: {
  mode: SessionMode;
  user: Pick<User, 'isFirstLogin'> | null | undefined;
  onboardingDone: boolean;
  setupStep?: SetupStep | null;
  permissionsGranted?: boolean | null;
}): StartRoute | null {
  if (input.mode === 'fleet') return 'fleet';
  if (input.mode === 'consumer') {
    if (!input.user) return null; // still loading
    const step = input.setupStep ?? (input.user.isFirstLogin ? 'profile' : 'done');
    if (step === 'done') return 'home';
    if (step !== 'permissions') return step;
    // Reopened on Permissions: both already on means setup is done.
    if (input.permissionsGranted == null) return null;
    return input.permissionsGranted ? 'home' : 'permissions';
  }
  return input.onboardingDone ? 'login' : 'onboarding';
}

export function guardRoute(
  group: RouteGroup,
  input: {
    mode: SessionMode;
    fleetEnabled: boolean;
    setupStep?: SetupStep | null;
    screen?: string;
  },
): GuardDecision {
  switch (group) {
    case 'auth':
      return input.mode === 'none' ? 'allow' : 'redirect';
    case 'fleet-auth':
      return input.mode === 'none' && input.fleetEnabled ? 'allow' : 'redirect';
    case 'setup':
      // Only the current step opens, so a finished step never shows again.
      if (input.mode !== 'consumer' || !input.setupStep || input.setupStep === 'done') {
        return 'redirect';
      }
      return !input.screen || input.screen === input.setupStep ? 'allow' : 'redirect';
    case 'app':
      return input.mode === 'consumer' && input.setupStep === 'done' ? 'allow' : 'redirect';
    case 'fleet':
      if (input.mode !== 'fleet') return 'redirect';
      return input.fleetEnabled ? 'allow' : 'end-session';
  }
}
