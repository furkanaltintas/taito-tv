/** Shared by the form and the server, so both apply the same rules. */
export const CONTACT_EMAIL = 'hello@taito.studio';

export const SCOPES = ['website', 'motion', 'instrument', 'other'] as const;
export const TIMELINES = ['soon', 'quarter', 'later'] as const;
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const LIMITS = {nameMin: 2, name: 80, email: 120, messageMin: 12, message: 1500};

export interface ContactResponse {
  reference: string;
}
