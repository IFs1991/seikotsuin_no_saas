/**
 * Public API Schemas
 *
 * Non-authenticated customer API validation schemas
 * @see docs/stabilization/spec-rls-tenant-boundary-v0.1.md - Customer Access Model
 */

import { z } from 'zod';
import { isJSTDateString } from '@/lib/jst';

// ================================================================
// Common Validation
// ================================================================

export const clinicIdSchema = z.string().uuid('clinic_id must be a valid UUID');

// ================================================================
// GET /api/public/menus - Menu Listing
// ================================================================

export const menusQuerySchema = z.object({
  clinic_id: clinicIdSchema,
  category: z.string().optional(),
});

export type MenusQueryDTO = z.infer<typeof menusQuerySchema>;

const optionIdsSchema = z
  .array(z.string().min(1).max(100))
  .max(20)
  .refine(ids => ids.length === new Set(ids).size, 'Duplicate option');

// ================================================================
// GET /api/public/resources - Public Resource Listing
// ================================================================

export const resourcesQuerySchema = z.object({
  clinic_id: clinicIdSchema,
  type: z.enum(['staff', 'room', 'bed', 'device']).optional(),
});

export type ResourcesQueryDTO = z.infer<typeof resourcesQuerySchema>;

// ================================================================
// GET /api/public/availability - Public Availability
// ================================================================

const dateOnlySchema = z
  .string()
  .refine(isJSTDateString, 'date must be a valid YYYY-MM-DD calendar date');

export const availabilityQuerySchema = z.object({
  option_ids: optionIdsSchema.optional(),
  clinic_id: clinicIdSchema,
  menu_id: z.string().uuid('menu_id must be a valid UUID'),
  resource_id: z.union([
    z.literal('any'),
    z.string().uuid('resource_id must be a valid UUID or "any"'),
  ]),
  date_from: dateOnlySchema,
  date_to: dateOnlySchema,
});

export type AvailabilityQueryDTO = z.infer<typeof availabilityQuerySchema>;

// ================================================================
// GET /api/public/booking-form - Public Booking Form Settings
// ================================================================

export const bookingFormQuerySchema = z.object({
  clinic_id: clinicIdSchema,
});

export type BookingFormQueryDTO = z.infer<typeof bookingFormQuerySchema>;

// ================================================================
// GET/PATCH /api/public/my-reservations - LIFF My Page
// ================================================================

export const myReservationsQuerySchema = z.object({
  clinic_id: clinicIdSchema,
});

export const myReservationsConsentUpdateSchema = z.object({
  clinic_id: clinicIdSchema,
  consent_marketing: z.boolean(),
});

export const publicStaffPreferencesQuerySchema = z.object({
  clinic_id: clinicIdSchema,
});

export const publicStaffAvailabilityEventQuerySchema = z.object({
  clinic_id: clinicIdSchema,
});

export const publicStaffPreferenceUpdateSchema = z.object({
  clinic_id: clinicIdSchema,
  staff_id: z.string().uuid('staff_id must be a valid UUID'),
  notification_enabled: z.boolean(),
});

export const publicReservationCancelSchema = z.object({
  clinic_id: clinicIdSchema,
});

// ================================================================
// POST /api/public/reservations - Reservation Creation
// ================================================================

const bookingFormResponseValueSchema = z.union([
  z.string().max(1000),
  z.boolean(),
  z.array(z.string().max(50)).max(20),
]);

export const reservationCreateSchema = z.object({
  handoff_token: z.string().min(1).max(4096).optional(),
  option_ids: optionIdsSchema.optional(),
  expected_price: z.number().nonnegative().finite().optional(),
  clinic_id: clinicIdSchema,
  customer_name: z
    .string()
    .trim()
    .min(1, 'customer_name is required')
    .max(255, 'customer_name must be 255 characters or less'),
  customer_phone: z
    .string()
    .trim()
    .max(20, 'customer_phone must be 20 characters or less')
    .optional(),
  customer_email: z.string().email('Invalid email address').optional(),
  customer_name_kana: z.string().trim().max(255).optional(),
  birth_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'birth_date must be YYYY-MM-DD')
    .optional(),
  gender: z.string().trim().max(50).optional(),
  menu_id: z.string().uuid('menu_id must be a valid UUID'),
  resource_id: z.union([
    z.literal('any'),
    z.string().uuid('resource_id must be a valid UUID or "any"'),
  ]),
  start_time: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/,
      'start_time must be ISO 8601 format with timezone offset'
    )
    .refine(
      value =>
        isJSTDateString(value.slice(0, 10)) &&
        Number.isFinite(Date.parse(value)),
      'Invalid timestamp'
    ),
  notes: z
    .string()
    .max(1000, 'notes must be 1000 characters or less')
    .optional(),
  intake_responses: z
    .array(
      z
        .object({
          id: z.string().trim().min(1).max(100),
          value: bookingFormResponseValueSchema,
        })
        .required()
    )
    .max(20)
    .default([]),
  consents: z.record(z.boolean()).default({}),
  channel: z.enum(['web', 'line']).default('web'),
  line_id_token: z.string().trim().min(1).max(5000).optional(),
  turnstile_token: z.string().trim().min(1).max(4096).optional(),
  campaign_id: z.string().uuid('campaign_id must be a valid UUID').optional(),
  availability_event_id: z
    .string()
    .uuid('availability_event_id must be a valid UUID')
    .optional(),
});

export type ReservationCreateDTO = z.infer<typeof reservationCreateSchema>;
