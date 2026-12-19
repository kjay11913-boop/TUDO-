export const DEMO_OTP = "123456";
export const OTP_TTL_MS = 5 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;

export type OtpChallenge = {
  code: string;
  expiresAt: number;
  attempts: number;
};

const globalStore = globalThis as unknown as { __tudoOtpStore?: Map<string, OtpChallenge> };

export const otpStore: Map<string, OtpChallenge> =
  globalStore.__tudoOtpStore ?? (globalStore.__tudoOtpStore = new Map<string, OtpChallenge>());
