// HubSpot's default `numemployees` stored values (read 2026-10-10). Sent exactly as HubSpot stores them.
// One list for the consulting form and the newsletter sign-up (fenlon11/pmOS#3984). Kept free of zod and
// other imports so the newsletter form, on every page, ships only this array.
export const COMPANY_SIZES = ['1-5', '5-25', '25-50', '50-100', '100-500', '500-1000', '1000+'] as const;
