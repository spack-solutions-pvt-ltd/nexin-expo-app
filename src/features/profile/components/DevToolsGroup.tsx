import { LayoutGrid, ShieldCheck, type LucideIcon } from 'lucide-react-native';

import ProfileGroup from './ProfileGroup';
import ProfileRow from './ProfileRow';

import { useTheme } from '@/shared/theme';

import { PROFILE_COPY } from '../constants/profile.constants';

type DevToolsGroupProps = {
  onUiKit: () => void;
  onCookieCheck: () => void;
};

// Non-production builds only.
const DevToolsGroup = ({ onUiKit, onCookieCheck }: DevToolsGroupProps) => {
  const t = useTheme();
  const icon = (Icon: LucideIcon) => (
    <Icon color={t.colors.textSecondary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
  );

  return (
    <ProfileGroup title={PROFILE_COPY.developer}>
      <ProfileRow
        first
        tone="neutral"
        icon={icon(LayoutGrid)}
        title={PROFILE_COPY.uiKit}
        onPress={onUiKit}
      />
      <ProfileRow
        tone="neutral"
        icon={icon(ShieldCheck)}
        title={PROFILE_COPY.cookieCheck}
        onPress={onCookieCheck}
      />
    </ProfileGroup>
  );
};

export default DevToolsGroup;
