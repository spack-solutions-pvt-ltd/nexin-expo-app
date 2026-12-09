import { fireEvent, screen } from '@testing-library/react-native';
import { CircleCheck } from 'lucide-react-native';

import { AppNotice } from '@/shared/components';

import { renderWithApp } from '../helpers/render';

describe('AppNotice', () => {
  it('shows a title and body, and can be announced as an alert', async () => {
    await renderWithApp(
      <AppNotice tone="success" icon={CircleCheck} title="Done" body="All good" alert testID="n" />,
    );

    expect(screen.getByText('Done')).toBeTruthy();
    expect(screen.getByText('All good')).toBeTruthy();
    expect(screen.getByTestId('n').props.accessibilityRole).toBe('alert');
  });

  it('runs the action when its button is pressed', async () => {
    const onPress = jest.fn();
    await renderWithApp(
      <AppNotice tone="danger" body="Could not load" action={{ label: 'Retry', onPress }} />,
    );

    expect(screen.getByText('Could not load')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Retry' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('has no alert role unless asked', async () => {
    await renderWithApp(<AppNotice tone="info" body="Note" testID="n" />);
    expect(screen.getByTestId('n').props.accessibilityRole).toBeUndefined();
  });
});
