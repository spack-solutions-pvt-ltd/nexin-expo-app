import { CircleAlert, RefreshCw, WifiOff } from 'lucide-react-native';

import AppEmptyState from './AppEmptyState';

import { OFFLINE_COPY, useOnline } from '@/core/network';

export type AppErrorStateProps = {
  message: string;
  title?: string;
  onRetry?: () => void;
  retryLabel?: string;
};

const AppErrorState = ({
  message,
  title = 'Something went wrong',
  onRetry,
  retryLabel = 'Retry',
}: AppErrorStateProps) => {
  const offline = useOnline() === false;

  return (
    <AppEmptyState
      icon={offline ? WifiOff : CircleAlert}
      title={offline ? OFFLINE_COPY.errorTitle : title}
      description={offline ? OFFLINE_COPY.errorBody : message}
      actionLabel={onRetry ? retryLabel : undefined}
      actionIcon={RefreshCw}
      onAction={onRetry}
    />
  );
};

export default AppErrorState;
