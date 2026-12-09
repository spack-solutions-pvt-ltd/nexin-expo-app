// Hidden where it would cover the live screen, the camera or a bottom action.
const TAB_PATHS = ['/home', '/stations', '/wallet', '/profile', '/scanner'];

const HIDDEN = [
  /^\/scan$/,
  /^\/charging-summary$/,
  /^\/charging\/(?!history$)[^/]+$/,
  /^\/wallet\/add$/,
  /^\/vehicles\/add$/,
  /^\/vehicles\/[^/]+\/edit$/,
  /^\/profile\/edit$/,
];

export type ResumePlacement = 'tabs' | 'screen';

export function showResumeBar(pathname: string, placement: ResumePlacement): boolean {
  const onTab = TAB_PATHS.includes(pathname);
  if (placement === 'tabs') return onTab;
  return !onTab && !HIDDEN.some(rule => rule.test(pathname));
}
