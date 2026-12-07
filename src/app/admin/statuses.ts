// Client-safe copy of the lead statuses (store.ts is server-only).
export const LEAD_STATUSES_CLIENT = ["new", "contacted", "proposal", "won", "lost"] as const;
export type LeadStatusClient = (typeof LEAD_STATUSES_CLIENT)[number];
