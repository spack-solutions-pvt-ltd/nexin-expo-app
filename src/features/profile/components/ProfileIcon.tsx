import ProfileGlyph, { type ProfileGlyphName } from './ProfileGlyph';

import { icon, useTheme } from '@/shared/theme';

type ProfileIconProps = {
  name: ProfileGlyphName;
  tone?: 'accent' | 'neutral' | 'danger';
};

// A row's duotone icon, inked by tone.
const ProfileIcon = ({ name, tone = 'accent' }: ProfileIconProps) => {
  const t = useTheme();
  const inks = {
    accent: t.colors.accentText,
    neutral: t.colors.textSecondary,
    danger: t.colors.dangerText,
  };

  return <ProfileGlyph name={name} color={inks[tone]} size={icon.control} />;
};

export default ProfileIcon;
