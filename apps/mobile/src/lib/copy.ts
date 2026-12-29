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
    profileTitle: 'Profile',
  },

  join: {
    welcomeTitle: 'Work with Handhop',
    welcomeSubtitle: 'Why Specialists join:',
    benefits: [
      'Clients are checked by phone number before they can book.',
      'You set your own price in your quote.',
      'You pay the flat fee only when you accept a job.',
      'Your ratings build your name.',
      'You choose when you are Available.',
    ],
    start: 'Start sign-up',
    title: 'Tell us who you are',
    subtitle: 'An Admin checks your ID before you can take jobs. This usually takes a short while.',
    idNumberLabel: 'ID number',
    idNumberHint: 'As written on your ID',
    idPhotoLabel: 'Photo of your ID',
    selfieLabel: 'Selfie',
    selfieHint: 'Look at the camera. Your face and ID must be clear.',
    areaLabel: 'Where you work',
    takePhoto: 'Take photo',
    retakePhoto: 'Take photo again',
    chooseFromPhotos: 'Choose from photos',
    photoReady: 'Photo added',
    send: 'Send for checking',
    sending: 'Sending',
    needAll: 'Add your ID number, both photos and your area.',
    cameraDenied: 'Allow the camera in Settings to take this photo.',
    rejectedTitle: 'We could not approve you yet',
    rejectedHint: 'Fix this and send your details again.',
    waitingTitle: 'Waiting for approval',
    waitingBody: 'An Admin is checking your ID. You will be able to take jobs once you are approved.',
    checkAgain: 'Check again',
    stillWaiting: 'Still waiting. We will let you know.',
  },

  profile: {
    title: 'Profile',
    verified: 'Verified',
    statusTitle: 'Your status',
    statusHint: 'Clients only see you as bookable when you are Available.',
    available: 'Available',
    busy: 'Busy',
    offline: 'Offline',
    areaLabel: 'Area',
    pricesTitle: 'Starts at',
    pricesHint: 'Clients see this price on your profile. You set the real price in each quote.',
    priceLabel: (name: string) => `${name} starts at (pesos)`,
    pricePlaceholder: 'Leave empty if you do not offer this',
    badPrice: 'Enter a price in pesos, like 500.',
    save: 'Save prices',
    saving: 'Saving',
    saved: 'Saved.',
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
