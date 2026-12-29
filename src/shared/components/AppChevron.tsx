import { ChevronRight } from 'lucide-react-native';

import { useTheme } from '@/shared/theme';

// The trailing "›" on every card that opens another screen, so they all read as tappable.
const AppChevron = () => {
  const t = useTheme();
  return (
    <ChevronRight color={t.colors.textTertiary} size={t.icon.meta} strokeWidth={t.icon.stroke} />
  );
};

export default AppChevron;
