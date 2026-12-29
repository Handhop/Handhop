import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { ErrorMessage } from '@/components/ErrorMessage';
import { NextStepLine } from '@/components/NextStepLine';
import { StatusPill } from '@/components/StatusPill';

describe('Button', () => {
  it('shows its label and runs onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="Send code" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does nothing while loading', async () => {
    const onPress = jest.fn();
    await render(<Button label="Send code" onPress={onPress} loading />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('does nothing when disabled', async () => {
    const onPress = jest.fn();
    await render(<Button label="Send code" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Send code' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('StatusPill', () => {
  it('shows the status name in plain words', async () => {
    await render(<StatusPill status="on_the_way" />);
    expect(screen.getByText('On the Way')).toBeTruthy();
  });
});

describe('NextStepLine', () => {
  it('says what the Client is waiting for', async () => {
    await render(<NextStepLine status="pending" viewer="client" />);
    expect(screen.getByText('Waiting for the Specialist to accept.')).toBeTruthy();
  });

  it('says what the Specialist should do', async () => {
    await render(<NextStepLine status="accepted" viewer="specialist" />);
    expect(screen.getByText('You accepted this job. Tap On the Way when you leave.')).toBeTruthy();
  });
});

describe('EmptyState', () => {
  it('shows a title and a hint', async () => {
    await render(<EmptyState title="No jobs yet." hint="New requests will show up here." />);
    expect(screen.getByText('No jobs yet.')).toBeTruthy();
    expect(screen.getByText('New requests will show up here.')).toBeTruthy();
  });
});

describe('ErrorMessage', () => {
  it('shows the message and lets the person try again', async () => {
    const onRetry = jest.fn();
    await render(<ErrorMessage message="No connection." onRetry={onRetry} />);
    expect(screen.getByText('No connection.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('has no retry button when there is nothing to retry', async () => {
    await render(<ErrorMessage message="Nope." />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
