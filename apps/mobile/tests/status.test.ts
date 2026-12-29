import { BOOKING_STATUSES, isBookingStatus, nextStep, statusLabel } from '@/lib/status';

describe('booking statuses', () => {
  it('has the seven statuses from the spec and no Paused', () => {
    expect(BOOKING_STATUSES).toEqual([
      'pending',
      'accepted',
      'on_the_way',
      'in_progress',
      'completed',
      'cancelled',
      'disputed',
    ]);
  });

  it('has a label and a next step for both people on every status', () => {
    for (const status of BOOKING_STATUSES) {
      expect(statusLabel(status).length).toBeGreaterThan(0);
      expect(nextStep(status, 'client').length).toBeGreaterThan(0);
      expect(nextStep(status, 'specialist').length).toBeGreaterThan(0);
    }
  });

  it('uses the spec wording for a Pending booking', () => {
    expect(statusLabel('pending')).toBe('Pending');
    expect(nextStep('pending', 'client')).toBe('Waiting for the Specialist to accept.');
  });

  it('uses the names from the spec', () => {
    expect(statusLabel('on_the_way')).toBe('On the Way');
    expect(statusLabel('in_progress')).toBe('In Progress');
  });

  it('knows what is and is not a status', () => {
    expect(isBookingStatus('pending')).toBe(true);
    expect(isBookingStatus('paused')).toBe(false);
  });
});
