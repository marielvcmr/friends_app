import { z } from 'zod';
import { AVATAR_COLORS, INTERESTS } from '../constants/interests.js';
import { ageFromBirthDate, isCalendarDate } from '../utils/dates.js';

const personName = z.string()
  .trim()
  .min(2)
  .max(15)
  .regex(/^\p{L}+$/u, 'Use letters only')
  .transform(value => {
    const [first, ...rest] = [...value];
    return first.toUpperCase() + rest.join('').toLowerCase();
  });

export const passwordSchema = z.string()
  .min(8)
  .max(20)
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[a-z]/, 'Include a lowercase letter')
  .regex(/[0-9]/, 'Include a number')
  .regex(/[.#$*]/, 'Include one of . # $ *')
  .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Password is too long for bcrypt');

export const profileFields = {
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._]{3,20}$/),
  email: z.string().trim().toLowerCase().pipe(z.email()),
  name: personName,
  lastName: personName,
  birthDate: z.string().refine(
    value => isCalendarDate(value) && ageFromBirthDate(value) >= 18,
    'Enter a valid YYYY-MM-DD birth date for someone age 18 or older',
  ),
  bio: z.string().trim().max(300),
  interests: z.array(z.enum(INTERESTS))
    .min(2)
    .max(10)
    .refine(values => new Set(values).size === values.length, 'Use distinct interests'),
  avatarColor: z.enum(AVATAR_COLORS),
};

export const updateProfileSchema = z.strictObject({
  ...profileFields,
  password: passwordSchema,
  currentPassword: z.string().min(1),
}).partial().superRefine((input, context) => {
  const { currentPassword, ...changes } = input;

  if (Object.keys(changes).length === 0) {
    context.addIssue({ code: 'custom', message: 'Provide at least one profile field' });
  }

  if ((changes.email !== undefined || changes.password !== undefined) && !currentPassword) {
    context.addIssue({
      code: 'custom',
      path: ['currentPassword'],
      message: 'Current password is required to change email or password',
    });
  }
});

const interestFilterSchema = z.string()
  .max(250)
  .transform(value => value.split(',').map(interest => interest.trim()))
  .pipe(z.array(z.enum(INTERESTS)).min(1).max(INTERESTS.length))
  .transform(interests => [...new Set(interests)]);

export const exploreUsersSchema = z.strictObject({
  q: z.string().trim().max(50).optional(),
  interests: interestFilterSchema.optional(),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const userProfileParamsSchema = z.strictObject({
  id: z.string()
    .regex(/^[a-fA-F0-9]{24}$/, 'Expected a MongoDB ObjectId')
    .toLowerCase(),
});

export const deleteAccountSchema = z.strictObject({
  currentPassword: z.string().min(1),
});
