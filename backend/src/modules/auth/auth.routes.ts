import { Router } from 'express';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { redis } from '../../config/redis.js';
import { env } from '../../config/env.js';
import { createPresignedUploadUrl } from '../../config/s3.js';
import { requireAuth, type AuthPayload } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { generateReferralCode } from '../../utils/geo.js';

export const authRouter = Router();

const sendOtpSchema = z.object({
  phone: z.string().regex(/^\+?[0-9]{10,15}$/, 'Valid 10-15 digit phone required'),
  role: z.enum(['CUSTOMER', 'RIDER']).optional().default('CUSTOMER'),
});

const verifyOtpSchema = z.object({
  phone: z.string().regex(/^\+?[0-9]{10,15}$/),
  otp: z.string().length(4),
  role: z.enum(['CUSTOMER', 'RIDER']).optional().default('CUSTOMER'),
  name: z.string().min(2).max(80).optional(),
  referralCode: z.string().optional(),
});

const socialLoginSchema = z.object({
  provider: z.enum(['GOOGLE', 'APPLE']),
  email: z.string().email(),
  name: z.string().min(1).max(80),
  phone: z.string().regex(/^\+?[0-9]{10,15}$/).optional(),
});

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z
    .string()
    .regex(/^\+?[0-9]{10,15}$/, 'Valid 10-15 digit phone required')
    .optional()
    .or(z.literal('')),
  role: z.enum(['CUSTOMER', 'RIDER']).optional().default('CUSTOMER'),
  referralCode: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Valid email required'),
  password: z.string().min(1, 'Password is required'),
});

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const keyBuffer = Buffer.from(key, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derived);
}

const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  email: z.string().email().optional(),
  preferredLang: z.string().min(2).max(10).optional(),
  avatarUrl: z.string().url().optional(),
});

async function issueTokens(user: { id: string; role: AuthPayload['role']; phone: string | null }) {
  const payload: AuthPayload = { sub: user.id, role: user.role, phone: user.phone || '' };
  const accessToken = jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  const refreshToken = crypto.randomBytes(40).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await prisma.refreshToken.create({
    data: { token: refreshToken, userId: user.id, expiresAt },
  });

  return { accessToken, refreshToken };
}

authRouter.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof registerSchema>;
    const normalizedEmail = body.email.trim().toLowerCase();
    const cleanPhone = body.phone?.trim() || null;

    const existingEmail = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (existingEmail) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    if (cleanPhone) {
      const existingPhone = await prisma.user.findUnique({ where: { phone: cleanPhone } });
      if (existingPhone) {
        throw new AppError('An account with this phone number already exists', 409, 'PHONE_EXISTS');
      }
    }

    const referrer = body.referralCode
      ? await prisma.user.findUnique({ where: { referralCode: body.referralCode.trim().toUpperCase() } })
      : null;

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: body.name.trim(),
          email: normalizedEmail,
          phone: cleanPhone,
          passwordHash: hashPassword(body.password),
          role: body.role,
          rideOtp: String(Math.floor(1000 + Math.random() * 9000)),
          referralCode: generateReferralCode(body.name || normalizedEmail),
          referredById: referrer?.id,
        },
      });

      await tx.wallet.create({
        data: {
          userId: created.id,
          balance: referrer ? 50 : 0,
          ...(referrer
            ? {
                transactions: {
                  create: {
                    title: 'Referral Welcome Bonus',
                    subtitle: `Joined using ${referrer.referralCode}`,
                    amount: 50,
                    type: 'CREDIT',
                    category: 'REFERRAL',
                  },
                },
              }
            : {}),
        },
      });

      if (body.role === 'RIDER') {
        await tx.riderProfile.create({ data: { userId: created.id } });
      }

      await tx.notification.create({
        data: {
          userId: created.id,
          title: 'Book your first ride & get 50% OFF!',
          body: 'Use code BACRIDE50 for 50% off up to ₹40 on your first ride.',
        },
      });

      return created;
    });

    const tokens = await issueTokens(user);
    res.status(201).json({
      success: true,
      data: {
        isNewUser: true,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          email: user.email,
          role: user.role,
          preferredLang: user.preferredLang,
          referralCode: user.referralCode,
          avatarUrl: user.avatarUrl,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (user.status === 'BLOCKED') {
      throw new AppError('Account is blocked. Contact support.', 403, 'ACCOUNT_BLOCKED');
    }

    const tokens = await issueTokens(user);
    res.json({
      success: true,
      data: {
        isNewUser: false,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          email: user.email,
          role: user.role,
          preferredLang: user.preferredLang,
          referralCode: user.referralCode,
          avatarUrl: user.avatarUrl,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/otp/send', validateBody(sendOtpSchema), async (req, res, next) => {
  try {
    const { phone } = req.body as z.infer<typeof sendOtpSchema>;
    const otp = env.SIMULATED_OTP_ENABLED
      ? env.SIMULATED_OTP_CODE
      : String(Math.floor(1000 + Math.random() * 9000));

    await redis.set(`otp:${phone}`, otp, 'EX', 300);

    res.json({
      success: true,
      data: {
        phone,
        expiresInSeconds: 300,
        simulated: env.SIMULATED_OTP_ENABLED,
        ...(env.SIMULATED_OTP_ENABLED ? { devOtp: otp } : {}),
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/otp/verify', validateBody(verifyOtpSchema), async (req, res, next) => {
  try {
    const { phone, otp, role, name, referralCode } = req.body as z.infer<typeof verifyOtpSchema>;
    const storedOtp = await redis.get(`otp:${phone}`);

    const isSimulatedValid = env.SIMULATED_OTP_ENABLED && otp === env.SIMULATED_OTP_CODE;
    if (!isSimulatedValid && (!storedOtp || storedOtp !== otp)) {
      throw new AppError('Invalid or expired OTP', 401, 'INVALID_OTP');
    }

    await redis.del(`otp:${phone}`);

    let user = await prisma.user.findUnique({ where: { phone } });
    let isNewUser = false;

    if (!user) {
      isNewUser = true;
      const referrer = referralCode
        ? await prisma.user.findUnique({ where: { referralCode } })
        : null;

      user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            phone,
            name: name || (role === 'RIDER' ? 'Bacride Partner' : 'Bacride User'),
            role,
            referralCode: generateReferralCode(phone),
            referredById: referrer?.id,
          },
        });

        await tx.wallet.create({
          data: {
            userId: created.id,
            balance: referrer ? 50 : 0,
            ...(referrer
              ? {
                  transactions: {
                    create: {
                      title: 'Referral Welcome Bonus',
                      subtitle: `Joined using ${referrer.referralCode}`,
                      amount: 50,
                      type: 'CREDIT',
                      category: 'REFERRAL',
                    },
                  },
                }
              : {}),
          },
        });

        if (role === 'RIDER') {
          await tx.riderProfile.create({ data: { userId: created.id } });
        }

        await tx.notification.create({
          data: {
            userId: created.id,
            title: 'Welcome to Bacride!',
            body: 'Use code BACRIDE50 for 50% off up to ₹40 on your first ride.',
          },
        });

        return created;
      });
    }

    if (user.status === 'BLOCKED') {
      throw new AppError('Account is blocked. Contact support.', 403, 'ACCOUNT_BLOCKED');
    }

    const tokens = await issueTokens(user);
    res.json({
      success: true,
      data: {
        isNewUser,
        user: {
          id: user.id,
          phone: user.phone,
          name: user.name,
          email: user.email,
          role: user.role,
          preferredLang: user.preferredLang,
          referralCode: user.referralCode,
          avatarUrl: user.avatarUrl,
        },
        ...tokens,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/social', validateBody(socialLoginSchema), async (req, res, next) => {
  try {
    const { email, name, phone } = req.body as z.infer<typeof socialLoginSchema>;
    let user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      const generatedPhone = phone || `social_${crypto.randomBytes(5).toString('hex')}`;
      user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email,
            name,
            phone: generatedPhone,
            role: 'CUSTOMER',
            referralCode: generateReferralCode(name),
          },
        });
        await tx.wallet.create({ data: { userId: created.id, balance: 0 } });
        return created;
      });
    }

    if (user.status === 'BLOCKED') {
      throw new AppError('Account is blocked. Contact support.', 403, 'ACCOUNT_BLOCKED');
    }

    const tokens = await issueTokens(user);
    res.json({ success: true, data: { user, ...tokens } });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', validateBody(refreshSchema), async (req, res, next) => {
  try {
    const { refreshToken } = req.body as z.infer<typeof refreshSchema>;
    const existing = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true },
    });

    if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
      throw new AppError('Invalid or expired refresh token', 401, 'INVALID_REFRESH_TOKEN');
    }

    await prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    const tokens = await issueTokens(existing.user);
    res.json({ success: true, data: tokens });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const refreshToken = req.body?.refreshToken as string | undefined;
    if (refreshToken) {
      await prisma.refreshToken.updateMany({
        where: { token: refreshToken, userId: req.user!.sub },
        data: { revokedAt: new Date() },
      });
    }
    res.json({ success: true, data: { loggedOut: true } });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    let user = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      include: { wallet: true },
    });
    if (!user) throw new AppError('User not found', 404, 'NOT_FOUND');

    if (!user.rideOtp) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { rideOtp: String(Math.floor(1000 + Math.random() * 9000)) },
        include: { wallet: true },
      });
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        phone: user.phone,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        rideOtp: user.rideOtp,
        avatarUrl: user.avatarUrl,
        preferredLang: user.preferredLang,
        referralCode: user.referralCode,
        walletBalance: Number(user.wallet?.balance ?? 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/me', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const data = req.body as z.infer<typeof updateProfileSchema>;
    const updated = await prisma.user.update({
      where: { id: req.user!.sub },
      data,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/avatar-url', requireAuth, async (req, res, next) => {
  try {
    const contentType = (req.body?.contentType as string) || 'image/jpeg';
    const ext = contentType.split('/')[1] || 'jpg';
    const key = `avatars/${req.user!.sub}/${Date.now()}.${ext}`;
    const result = await createPresignedUploadUrl(key, contentType);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});
