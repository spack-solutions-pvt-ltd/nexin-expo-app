import type { Href } from 'expo-router';

import type { OnboardingSlide, SetupStep, StartRoute } from '../types/auth.types';

export const CONSUMER_OTP_LENGTH = 4;
export const FLEET_OTP_LENGTH = 4;
export const FLEET_ID_MIN_LENGTH = 4;
export const FLEET_ID_PATTERN = /^[A-Za-z0-9-]+$/;
export const OTP_RESEND_SECONDS = 30;
// TODO(backend): verify sometimes rejects a correct code on the first try (OPEN_QUESTIONS #57).
export const OTP_VERIFY_RETRY_DELAY_MS = 600;
export const SESSION_CHECK_TIMEOUT_MS = 25_000;
export const LOGOUT_TIMEOUT_MS = 8_000;
// Matches the dialog's fade-out, so Login replaces it only once it is gone.
export const LOGOUT_DIALOG_EXIT_MS = 220;

export const LOGOUT_COPY = {
  title: 'Log out?',
  message: 'Are you sure you want to log out of your account?',
  confirm: 'Yes, log out',
  cancel: 'Cancel',
} as const;

// Same value the old app wrote, so existing installs skip onboarding.
export const ONBOARDING_DONE_VALUE = 'completed';

export const SETUP_STEPS = [
  'profile',
  'vehicle',
  'permissions',
  'done',
] as const satisfies readonly SetupStep[];

export const START_HREF = {
  onboarding: '/(auth)/onboarding',
  login: '/(auth)/login',
  profile: '/(setup)/profile',
  vehicle: '/(setup)/vehicle',
  permissions: '/(setup)/permissions',
  // Not (tabs)/index: that would also be "/" and loop the guard redirect.
  home: '/(app)/(tabs)/home',
  fleet: '/(fleet)/fleet',
} as const satisfies Record<StartRoute, Href>;

export const FLEET_HREF = {
  login: '/(auth)/(fleet-auth)/fleet-login',
  otp: '/(auth)/(fleet-auth)/fleet-otp',
} as const satisfies Record<string, Href>;

export const LOGIN_COPY = {
  phone: { title: 'Enter mobile number', subtitle: "We'll send a confirmation code" },
  email: { title: 'Enter email', subtitle: "We'll send a verification code" },
} as const;

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'find',
    title: 'Find Chargers',
    description: 'Discover nearby charging stations with live availability and pricing',
  },
  {
    key: 'charge',
    title: 'Start Charging',
    description: 'Select a charger, enter amount, and start or stop charging instantly',
  },
  {
    key: 'pay',
    title: 'Pay & Track',
    description: 'Make secure payments, track sessions, manage vehicles, and get updates',
  },
];

export const FLEET_LOGIN_COPY = {
  badge: 'Fleet Operator',
  title: 'Fleet Operator Login',
  subtitle: 'Enter your Fleet ID and registered mobile number',
  fleetIdLabel: 'Fleet ID',
  fleetIdPlaceholder: 'e.g. FLT-2024-001',
  phoneLabel: 'Registered Mobile',
  submit: 'Access Fleet',
  info: 'Your Fleet ID was provided during onboarding. Contact support if you need help locating it.',
  sent: 'Verification code sent successfully',
} as const;

// Server text can be technical, so OTP failures show our own words.
export const OTP_ERROR_COPY = {
  invalid: 'Invalid OTP. Please try again.',
  tooMany: 'Too many attempts. Please wait a moment and try again.',
  unreachable: "Couldn't reach the server. Check your connection and try again.",
  failed: 'Something went wrong. Please try again.',
} as const;

export const OTP_COPY = {
  consumer: {
    title: 'Enter verification code',
    subtitle: (length: number) => `We've sent a ${length}-digit code to`,
    verify: 'Verify',
    helpPrompt: "Didn't receive the code?",
    resent: 'New OTP sent!',
    // Shown when the screen opens without a contact.
    fallbackContact: { phone: 'your number', email: 'your email' },
  },
  fleet: {
    title: 'Verify your identity',
    subtitle: (length: number) => `A ${length}-digit security code was sent to`,
    codeLabel: 'Enter security code',
    verify: 'Verify & Access Fleet',
    helpPrompt: 'Wrong number?',
    change: 'Change mobile',
    resent: 'New OTP sent successfully',
  },
} as const;
