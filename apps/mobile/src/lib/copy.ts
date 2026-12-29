// Every word the user reads lives here, in plain everyday English.
// Rules (constitution IV): buttons name the action, never "Submit" or "OK".
// Say who is waiting for whom. No jargon. No emojis.
// Use these words exactly: Client, Specialist, Admin, Wallet, Quote, Flat fee.

export const copy = {
  appName: 'Handhop',

  signIn: {
    title: 'Welcome to Handhop',
    subtitle: 'Enter your mobile number. We will text you a code.',
    roleLabel: 'I want to',
    roleClient: 'Book a Specialist',
    roleSpecialist: 'Work as a Specialist',
    phoneLabel: 'Mobile number',
    phoneHint: 'Example: 0917 123 4567',
    sendCode: 'Send code',
    sending: 'Sending code',
    badPhone: 'Enter a Philippine mobile number, like 0917 123 4567.',
    sendFailed: 'We could not send the code. Check your connection and try again.',
  },

  verify: {
    title: 'Enter your code',
    subtitle: (phone: string) => `We sent a 6 digit code to ${phone}.`,
    codeLabel: 'Code',
    confirm: 'Confirm code',
    confirming: 'Checking code',
    badCode: 'That code is not right. Check it and try again.',
    changeNumber: 'Use a different number',
    resend: 'Send a new code',
  },

  client: {
    homeTitle: 'Find a Specialist',
    homeEmpty: 'Nothing here yet.',
    homeEmptyHint: 'Search for Specialists near you will show up here.',
    bookingsTitle: 'My bookings',
    bookingsEmpty: 'You have no bookings yet.',
    bookingsEmptyHint: 'When you book a Specialist, you will see it here.',
  },

  specialist: {
    jobsTitle: 'Jobs',
    jobsEmpty: 'No jobs yet.',
    jobsEmptyHint: 'New requests from Clients will show up here.',
    walletTitle: 'Wallet',
    walletEmpty: 'Your Wallet is empty.',
    walletEmptyHint: 'Top up to see job details and accept jobs.',
  },

  account: {
    title: 'Account',
    signOut: 'Sign out',
    signedInAs: 'Signed in as',
  },

  errors: {
    generic: 'Something went wrong. Please try again.',
    offline: 'No connection. Check your internet and try again.',
    tryAgain: 'Try again',
  },
} as const;
