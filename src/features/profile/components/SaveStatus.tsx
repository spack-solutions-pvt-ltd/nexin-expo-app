import { AppNotice, AppText } from '@/shared/components';

import { EDIT_COPY } from '../constants/profile.constants';

type SaveStatusProps = {
  saveError: string | null;
  blocker: string | null;
  onRetry: () => void;
};

const SaveStatus = ({ saveError, blocker, onRetry }: SaveStatusProps) => {
  if (saveError) {
    return (
      <AppNotice
        testID="save-error"
        tone="danger"
        body={saveError}
        action={{ label: EDIT_COPY.retry, onPress: onRetry }}
      />
    );
  }

  if (!blocker) return null;

  return (
    <AppText variant="caption" tone="secondary" align="center">
      {blocker}
    </AppText>
  );
};

export default SaveStatus;
