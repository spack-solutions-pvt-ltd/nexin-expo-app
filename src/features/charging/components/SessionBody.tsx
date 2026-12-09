import { StyleSheet, View } from 'react-native';

import { CircleCheck } from 'lucide-react-native';
import Animated from 'react-native-reanimated';

import { AppErrorState, AppNotice } from '@/shared/components';

import SessionLoading from './SessionLoading';
import SessionRing from './SessionRing';
import SessionTiles from './SessionTiles';

import { space } from '@/shared/theme';

import { riseIn } from '@/shared/utils/motion';

import { SESSION_COPY } from '../constants/charging.constants';
import type { RingCenter, SessionTile } from '../utils/session';

type SessionBodyProps = {
  failed: boolean;
  errorMessage: string;
  onRetry: () => void;
  center: RingCenter | null;
  rows: SessionTile[][];
  live: boolean;
};

const SessionBody = ({ failed, errorMessage, onRetry, center, rows, live }: SessionBodyProps) => {
  if (failed) {
    return (
      <AppErrorState
        title={SESSION_COPY.loadError}
        message={errorMessage}
        onRetry={onRetry}
        retryLabel={SESSION_COPY.retry}
      />
    );
  }

  if (!center) return <SessionLoading />;

  return (
    <View style={styles.body}>
      {!live ? (
        <Animated.View entering={riseIn(0)}>
          <AppNotice
            tone="success"
            icon={CircleCheck}
            title={SESSION_COPY.completedTitle}
            body={SESSION_COPY.completedBody}
            alert
          />
        </Animated.View>
      ) : null}

      <SessionRing center={center} live={live} />
      <SessionTiles rows={rows} firstIndex={2} />
    </View>
  );
};

export default SessionBody;

const styles = StyleSheet.create({
  body: { flex: 1, gap: space[2] },
});
