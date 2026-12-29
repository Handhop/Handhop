// The seven booking statuses, with plain words for each side (FR-012).
// Every screen says what happens next and who is waiting for whom.
// Paused is Phase 2 and is not here.

export const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'on_the_way',
  'in_progress',
  'completed',
  'cancelled',
  'disputed',
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type Viewer = 'client' | 'specialist';

type StatusInfo = {
  label: string;
  client: string;
  specialist: string;
};

const INFO: Record<BookingStatus, StatusInfo> = {
  pending: {
    label: 'Pending',
    client: 'Waiting for the Specialist to accept.',
    specialist: 'A Client is waiting for your answer.',
  },
  accepted: {
    label: 'Accepted',
    client: 'The Specialist accepted. They will tell you when they are on the way.',
    specialist: 'You accepted this job. Tap On the Way when you leave.',
  },
  on_the_way: {
    label: 'On the Way',
    client: 'The Specialist is on the way. Waiting for their quote.',
    specialist: 'Send your quote to the Client. The Client is waiting for it.',
  },
  in_progress: {
    label: 'In Progress',
    client: 'The job is in progress.',
    specialist: 'Do the job, then tap Completed.',
  },
  completed: {
    label: 'Completed',
    client: 'The Specialist says the job is done. Please confirm the amount you paid.',
    specialist: 'Waiting for the Client to confirm the amount paid.',
  },
  cancelled: {
    label: 'Cancelled',
    client: 'This booking was cancelled.',
    specialist: 'This booking was cancelled.',
  },
  disputed: {
    label: 'Disputed',
    client: 'You reported a problem. We are looking into it.',
    specialist: 'The Client reported a problem. Please reply.',
  },
};

export function statusLabel(status: BookingStatus): string {
  return INFO[status].label;
}

/** The "what happens next" line for this person. */
export function nextStep(status: BookingStatus, viewer: Viewer): string {
  return INFO[status][viewer];
}

export function isBookingStatus(value: string): value is BookingStatus {
  return (BOOKING_STATUSES as readonly string[]).includes(value);
}
