import { z } from "zod";
import { MIN_REDEMPTION_POINTS, PAYMENT_KINDS, QR_RAILS, RAILS } from "./constants";

const phoneInput = z.string().trim().min(9, "Enter your phone number").max(24, "Phone number is too long");

export const requestOtpSchema = z.object({
  phone: phoneInput,
});

export const verifyOtpSchema = z.object({
  phone: phoneInput,
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export const quoteRequestSchema = z.object({
  kind: z.enum(PAYMENT_KINDS),
  amountMinor: z.number().int().min(10_000).max(100_000_000),
  rail: z.enum(RAILS),
});

export const rentPaymentSchema = z.object({
  propertyId: z.string().min(1, "Choose a property"),
  amountMinor: z
    .number()
    .int()
    .min(100_000, "Minimum rent payment is KES 1,000")
    .max(100_000_000, "Maximum rent payment is KES 1,000,000"),
  rail: z.enum(RAILS),
  idempotencyKey: z.string().trim().min(8, "Missing idempotency key").max(96),
});

export const utilityPaymentSchema = z.object({
  obligationId: z.string().min(1, "Choose a bill"),
  rail: z.enum(RAILS),
  idempotencyKey: z.string().trim().min(8, "Missing idempotency key").max(96),
});

export const keQrPaymentSchema = z.object({
  merchantId: z.string().min(1, "Choose a merchant"),
  amountMinor: z
    .number()
    .int()
    .min(10_000, "Minimum neighborhood payment is KES 100")
    .max(20_000_000, "Maximum neighborhood payment is KES 200,000"),
  rail: z.enum(QR_RAILS),
  idempotencyKey: z.string().trim().min(8, "Missing idempotency key").max(96),
});

export const redemptionSchema = z.object({
  points: z
    .number()
    .int()
    .min(MIN_REDEMPTION_POINTS, `Redeem at least ${MIN_REDEMPTION_POINTS} points`)
    .max(1_000_000, "That is more points than this demo allows in one redemption"),
});

export const cardUpdateSchema = z.object({
  frozen: z.boolean(),
});

export const aiChatSchema = z.object({
  message: z.string().trim().min(1, "Type a message first").max(500, "Keep messages under 500 characters"),
});

export const waitlistSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  role: z.enum(["TENANT", "LANDLORD", "MERCHANT"]),
  area: z.string().trim().max(80).optional().default(""),
});
