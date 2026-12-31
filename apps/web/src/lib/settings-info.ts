// Plain-English names for the settings. Order and groups are the order they show on the page.

export type SettingKind = "pesos" | "number" | "on_off" | "text";
export type SettingInfo = { key: string; label: string; hint: string; unit?: string; kind: SettingKind };

export const SETTING_GROUPS: { title: string; items: SettingInfo[] }[] = [
  {
    title: "Money",
    items: [
      {
        key: "flat_fee_centavos",
        label: "Flat fee per accepted job",
        hint: "Taken from the Specialist's Wallet when they accept a job.",
        unit: "pesos",
        kind: "pesos",
      },
      { key: "topup_min_centavos", label: "Smallest top-up", hint: "", unit: "pesos", kind: "pesos" },
      { key: "topup_max_centavos", label: "Largest top-up", hint: "", unit: "pesos", kind: "pesos" },
      {
        key: "topup_pay_to",
        label: "Where Specialists send top-up payments",
        hint: "Shown in the app, for example: GCash 0917 000 0000, Handhop.",
        kind: "text",
      },
    ],
  },
  {
    title: "Jobs and timers",
    items: [
      { key: "auto_complete_hours", label: "Close a finished job by itself after", hint: "If the Client does nothing.", unit: "hours", kind: "number" },
      { key: "free_cancel_hours", label: "Free cancel until", hint: "How long before the job a Client can cancel for free.", unit: "hours before", kind: "number" },
      { key: "late_grace_minutes", label: "Late after", hint: "Minutes after the booked time before a Specialist counts as late.", unit: "minutes", kind: "number" },
      { key: "client_no_show_wait_minutes", label: "Wait for the Client", hint: "How long a Specialist waits after \"I'm here\".", unit: "minutes", kind: "number" },
      { key: "specialist_no_show_wait_minutes", label: "Wait for the Specialist", hint: "Minutes after the booked time before a Client can report a no-show.", unit: "minutes", kind: "number" },
    ],
  },
  {
    title: "Blocks and bans",
    items: [
      { key: "client_strikes_to_block", label: "Client strikes that cause a block", hint: "", unit: "strikes", kind: "number" },
      { key: "client_strike_window_days", label: "Days a Client strike counts", hint: "", unit: "days", kind: "number" },
      { key: "client_block_first_hours", label: "First block for a Client", hint: "", unit: "hours", kind: "number" },
      { key: "client_block_repeat_days", label: "Later blocks for a Client", hint: "", unit: "days", kind: "number" },
      { key: "specialist_in_a_row", label: "Bad jobs in a row that block a Specialist", hint: "No-shows, back jobs or bad reviews.", unit: "jobs", kind: "number" },
      { key: "specialist_block_days", label: "Specialist block length", hint: "", unit: "days", kind: "number" },
      { key: "specialist_blocks_to_ban", label: "Blocks that cause a ban", hint: "", unit: "blocks", kind: "number" },
      { key: "specialist_ban_window_months", label: "Months the blocks are counted over", hint: "", unit: "months", kind: "number" },
    ],
  },
  {
    title: "Accounts",
    items: [
      { key: "profile_edit_cooldown_days", label: "Wait before changing name or email again", hint: "People can edit their details in the app, then must wait this long.", unit: "days", kind: "number" },
    ],
  },
  {
    title: "Alerts",
    items: [{ key: "sms_alerts_on", label: "Text message alerts", hint: "Send a text as well as a phone alert.", kind: "on_off" }],
  },
];

export const SETTING_BY_KEY = new Map(SETTING_GROUPS.flatMap((g) => g.items).map((i) => [i.key, i]));
