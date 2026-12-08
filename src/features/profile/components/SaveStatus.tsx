import { AppNotice, AppText } from '@/shared/components';

import { EDIT_COPY } from '../constants/profile.constants';

type SaveStatusProps = {
  saveError: string | null;
  // Why Save is off (e.g. the new phone still needs its code).
  blocker: string | null;
  onRetry: () => void;
};

// Above the Save button: the failed save with Retry, else why Save is off, else nothing.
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
