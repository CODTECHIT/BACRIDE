import { Router } from 'express';
import { DocType, VehicleCategory } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { createPresignedUploadUrl } from '../../config/s3.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import {
  acquireTripLock,
  releaseTripLock,
  removeRiderGeoLocation,
  updateRiderGeoLocation,
} from '../../services/geoMatcher.service.js';
import { emitToAdmin, emitToTrip, emitToUser } from '../../services/socket.js';
import { AppError } from '../../utils/AppError.js';
import { calculateRouteMetrics } from '../../utils/geo.js';

export const riderRouter = Router();
riderRouter.use(requireAuth, requireRole('RIDER', 'ADMIN'));

const profileUpdateSchema = z.object({
  vehicleType: z.nativeEnum(VehicleCategory).optional(),
  vehicleNumber: z.string().min(4).max(20).optional(),
  vehicleModel: z.string().min(2).max(60).optional(),
  upiId: z.string().max(80).optional(),
  bankAccount: z.string().max(40).optional(),
  ifscCode: z.string().max(20).optional(),
  bankName: z.string().max(120).optional(),
  branchName: z.string().max(120).optional(),
  accountHolderName: z.string().max(100).optional(),
  nomineeName: z.string().max(100).optional(),
  nomineeRelation: z.string().max(50).optional(),
  nomineePhone: z.string().max(20).optional(),
  onboardingSubmitted: z.boolean().optional(),
  approvalBannerDismissed: z.boolean().optional(),
});

const availabilitySchema = z.object({
  isOnline: z.boolean(),
  acceptsRide: z.boolean().optional(),
  acceptsParcel: z.boolean().optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  heading: z.number().min(0).max(360).optional().default(0),
  activeRideId: z.string().optional(),
});

const kycUploadSchema = z.object({
  docType: z.nativeEnum(DocType),
  contentType: z.string().default('image/jpeg'),
});

const kycSubmitSchema = z.object({
  docType: z.nativeEnum(DocType),
  s3Key: z.string().min(5),
});

const payoutSchema = z.object({
  amount: z.number().min(50).max(100000),
  method: z.enum(['UPI', 'BANK']).default('UPI'),
  destination: z.string().min(3).max(100),
});

async function ensureRiderProfile(userId: string) {
  let profile = await prisma.riderProfile.findUnique({
    where: { userId },
    include: { documents: true },
  });
  if (!profile) {
    profile = await prisma.riderProfile.create({
      data: { userId },
      include: { documents: true },
    });
  }
  return profile;
}

riderRouter.get('/profile', async (req, res, next) => {
  try {
    const profile = await ensureRiderProfile(req.user!.sub);
    res.json({ success: true, data: profile });
  } catch (err) {
    next(err);
  }
});

riderRouter.patch('/profile', validateBody(profileUpdateSchema), async (req, res, next) => {
  try {
    const profile = await ensureRiderProfile(req.user!.sub);
    const updated = await prisma.riderProfile.update({
      where: { id: profile.id },
      data: req.body,
      include: { documents: true },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/approval-banner/dismiss', async (req, res, next) => {
  try {
    const profile = await ensureRiderProfile(req.user!.sub);
    const updated = await prisma.riderProfile.update({
      where: { id: profile.id },
      data: { approvalBannerDismissed: true },
      include: { documents: true },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.get('/ifsc/:code', async (req, res, next) => {
  try {
    const code = String(req.params.code || '').trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
      throw new AppError('Invalid IFSC code format', 400, 'INVALID_IFSC');
    }
    const r = await fetch(`https://ifsc.razorpay.com/${code}`);
    if (!r.ok) {
      throw new AppError('IFSC code not found', 404, 'IFSC_NOT_FOUND');
    }
    const data = (await r.json()) as {
      IFSC?: string;
      BANK?: string;
      BRANCH?: string;
      CITY?: string;
      STATE?: string;
    };
    res.json({
      success: true,
      data: {
        ifsc: data.IFSC || code,
        bankName: data.BANK || '',
        branchName: data.BRANCH || '',
        city: data.CITY || '',
        state: data.STATE || '',
      },
    });
  } catch (err) {
    next(err);
  }
});

riderRouter.patch('/availability', validateBody(availabilitySchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof availabilitySchema>;
    const profile = await ensureRiderProfile(req.user!.sub);

    const updated = await prisma.riderProfile.update({
      where: { id: profile.id },
      data: {
        isOnline: body.isOnline,
        ...(body.acceptsRide !== undefined ? { acceptsRide: body.acceptsRide } : {}),
        ...(body.acceptsParcel !== undefined ? { acceptsParcel: body.acceptsParcel } : {}),
        ...(body.lat !== undefined ? { currentLat: body.lat } : {}),
        ...(body.lng !== undefined ? { currentLng: body.lng } : {}),
      },
    });

    if (body.isOnline && body.lat !== undefined && body.lng !== undefined) {
      await updateRiderGeoLocation(req.user!.sub, body.lat, body.lng, 0, updated.vehicleType);
    } else if (!body.isOnline) {
      await removeRiderGeoLocation(req.user!.sub);
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/location', validateBody(locationSchema), async (req, res, next) => {
  try {
    const { lat, lng, heading, activeRideId } = req.body as z.infer<typeof locationSchema>;
    const profile = await ensureRiderProfile(req.user!.sub);

    await prisma.riderProfile.update({
      where: { id: profile.id },
      data: { currentLat: lat, currentLng: lng },
    });

    await updateRiderGeoLocation(req.user!.sub, lat, lng, heading, profile.vehicleType);

    const locationEvent = {
      riderId: req.user!.sub,
      rideId: activeRideId,
      lat,
      lng,
      heading,
      vehicleType: profile.vehicleType,
      timestamp: Date.now(),
    };

    if (activeRideId) {
      emitToTrip(activeRideId, 'ride:location', locationEvent);
    }
    emitToAdmin('rider:location', locationEvent);

    res.json({ success: true, data: locationEvent });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/kyc/upload-url', validateBody(kycUploadSchema), async (req, res, next) => {
  try {
    const { docType, contentType } = req.body as z.infer<typeof kycUploadSchema>;
    const ext = contentType.split('/')[1] || 'jpg';
    const key = `kyc/${req.user!.sub}/${docType}-${Date.now()}.${ext}`;
    const result = await createPresignedUploadUrl(key, contentType);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/kyc/submit', validateBody(kycSubmitSchema), async (req, res, next) => {
  try {
    const { docType, s3Key } = req.body as z.infer<typeof kycSubmitSchema>;
    const profile = await ensureRiderProfile(req.user!.sub);

    const doc = await prisma.kycDocument.upsert({
      where: {
        riderProfileId_docType: { riderProfileId: profile.id, docType },
      },
      update: { s3Key, status: 'PENDING', rejectionNote: null },
      create: { riderProfileId: profile.id, docType, s3Key, status: 'PENDING' },
    });

    emitToAdmin('kyc:submitted', { riderProfileId: profile.id, doc });
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    next(err);
  }
});

riderRouter.get('/requests/nearby', async (_req, res, next) => {
  try {
    const recentCutoff = new Date(Date.now() - 30 * 60 * 1000);
    const [rides, parcels] = await Promise.all([
      prisma.ride.findMany({
        where: { status: 'SEARCHING', createdAt: { gte: recentCutoff } },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { customer: { select: { name: true, phone: true } } },
      }),
      prisma.parcel.findMany({
        where: { status: 'SEARCHING', createdAt: { gte: recentCutoff } },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { customer: { select: { name: true, phone: true } } },
      }),
    ]);

    res.json({ success: true, data: { rides, parcels } });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/trips/:id/accept', async (req, res, next) => {
  const tripId = String(req.params.id);
  const locked = await acquireTripLock(tripId, req.user!.sub);
  if (!locked) {
    next(new AppError('Ride is being claimed by another rider', 409, 'TRIP_LOCKED'));
    return;
  }

  try {
    const profile = await ensureRiderProfile(req.user!.sub);
    const ride = await prisma.ride.findUnique({ where: { id: tripId } });
    if (!ride || ride.status !== 'SEARCHING') {
      throw new AppError('Ride is no longer available', 409, 'TRIP_UNAVAILABLE');
    }

    const riderLat = Number(req.body?.lat ?? profile.currentLat ?? ride.pickupLat);
    const riderLng = Number(req.body?.lng ?? profile.currentLng ?? ride.pickupLng);

    const updated = await prisma.ride.update({
      where: { id: ride.id },
      data: {
        riderId: req.user!.sub,
        riderAcceptedLat: riderLat,
        riderAcceptedLng: riderLng,
        status: 'ACCEPTED',
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            riderProfile: {
              select: { vehicleType: true, vehicleNumber: true, vehicleModel: true, rating: true },
            },
          },
        },
      },
    });

    emitToTrip(ride.id, 'ride:status', {
      rideId: ride.id,
      status: 'ACCEPTED',
      rider: updated.rider,
      riderLocation: { lat: riderLat, lng: riderLng, heading: 0 },
    });
    emitToUser(ride.customerId, 'ride:accepted', updated);
    emitToAdmin('ride:updated', updated);

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  } finally {
    await releaseTripLock(tripId);
  }
});

riderRouter.post('/trips/:id/arrive', async (req, res, next) => {
  try {
    const ride = await prisma.ride.findFirst({
      where: { id: String(req.params.id), riderId: req.user!.sub },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    if (ride.status !== 'ACCEPTED') {
      throw new AppError(`Cannot mark arrived from ${ride.status}`, 400, 'INVALID_STATE');
    }

    const travelMetrics =
      ride.riderAcceptedLat != null && ride.riderAcceptedLng != null
        ? calculateRouteMetrics(
            ride.riderAcceptedLat,
            ride.riderAcceptedLng,
            ride.pickupLat,
            ride.pickupLng
          )
        : { distanceKm: 1.0 };

    const updated = await prisma.ride.update({
      where: { id: ride.id },
      data: {
        status: 'ARRIVED',
        riderTravelKm: travelMetrics.distanceKm,
      },
    });

    emitToTrip(ride.id, 'ride:status', { rideId: ride.id, status: 'ARRIVED' });
    emitToAdmin('ride:updated', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/trips/:id/start', async (req, res, next) => {
  try {
    const otp = String(req.body?.otp || '').trim();
    const ride = await prisma.ride.findFirst({
      where: { id: String(req.params.id), riderId: req.user!.sub },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    if (ride.status !== 'ARRIVED' && ride.status !== 'ACCEPTED') {
      throw new AppError(`Cannot start ride from ${ride.status}`, 400, 'INVALID_STATE');
    }
    if (ride.startOtp !== otp) {
      throw new AppError('Invalid Ride OTP', 400, 'INVALID_OTP');
    }

    const updated = await prisma.ride.update({
      where: { id: ride.id },
      data: { status: 'ON_TRIP', startedAt: new Date() },
    });

    emitToTrip(ride.id, 'ride:status', { rideId: ride.id, status: 'ON_TRIP' });
    emitToAdmin('ride:updated', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/trips/:id/complete', async (req, res, next) => {
  try {
    const ride = await prisma.ride.findFirst({
      where: { id: String(req.params.id), riderId: req.user!.sub },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    if (ride.status !== 'ON_TRIP') {
      throw new AppError(`Cannot complete ride from ${ride.status}`, 400, 'INVALID_STATE');
    }

    const collectedMethod =
      req.body?.paymentCollectedMethod === 'CASH'
        ? 'CASH'
        : req.body?.paymentCollectedMethod === 'ONLINE'
        ? 'ONLINE'
        : ride.paymentMethod === 'CASH'
        ? 'CASH'
        : 'ONLINE';

    const finalFare = Number(ride.estimatedFare);
    const config = await prisma.fareConfig.findUnique({ where: { vehicleType: ride.vehicleType } });
    const commissionPct = Number(config?.commissionPct ?? 15);
    const commission = Math.round((finalFare * commissionPct) / 100);
    const riderNet = Math.max(0, finalFare - commission);

    const updated = await prisma.$transaction(async (tx) => {
      const completed = await tx.ride.update({
        where: { id: ride.id },
        data: {
          status: 'COMPLETED',
          finalFare,
          paymentMethod: collectedMethod === 'CASH' ? 'CASH' : 'UPI',
          completedAt: new Date(),
        },
      });

      if (ride.paymentMethod === 'WALLET' && collectedMethod === 'ONLINE') {
        const customerWallet = await tx.wallet.findUnique({ where: { userId: ride.customerId } });
        if (customerWallet) {
          await tx.wallet.update({
            where: { id: customerWallet.id },
            data: { balance: { decrement: finalFare } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: customerWallet.id,
              title: `Ride #${ride.bookingCode}`,
              subtitle: `${ride.pickupAddress} → ${ride.dropAddress}`,
              amount: finalFare,
              type: 'DEBIT',
              category: 'RIDE',
              referenceId: ride.id,
            },
          });
        }
      }

      const riderWallet = await tx.wallet.findUnique({ where: { userId: req.user!.sub } });
      if (riderWallet) {
        if (collectedMethod === 'CASH') {
          await tx.wallet.update({
            where: { id: riderWallet.id },
            data: { companyDebt: { increment: commission } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: riderWallet.id,
              title: `Cash Ride Commission Due #${ride.bookingCode}`,
              subtitle: `Collected ₹${finalFare} cash • ${commissionPct}% fee added to company debt`,
              amount: commission,
              type: 'DEBIT',
              category: 'RIDE',
              referenceId: ride.id,
            },
          });
        } else {
          const currentDebt = Number(riderWallet.companyDebt ?? 0);
          const debtSettled = Math.min(currentDebt, riderNet);
          const creditToWallet = Math.max(0, riderNet - debtSettled);

          await tx.wallet.update({
            where: { id: riderWallet.id },
            data: {
              balance: { increment: creditToWallet },
              ...(debtSettled > 0 ? { companyDebt: { decrement: debtSettled } } : {}),
            },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: riderWallet.id,
              title: `Trip Earnings #${ride.bookingCode}`,
              subtitle:
                debtSettled > 0
                  ? `Net ₹${riderNet} - Debt settled ₹${debtSettled}`
                  : `Gross ₹${finalFare} - ${commissionPct}% fee ₹${commission}`,
              amount: creditToWallet,
              type: 'CREDIT',
              category: 'RIDE',
              referenceId: ride.id,
            },
          });
          if (debtSettled > 0) {
            await tx.walletTransaction.create({
              data: {
                walletId: riderWallet.id,
                title: `Debt Auto-Settled #${ride.bookingCode}`,
                subtitle: 'Deducted from online ride earnings',
                amount: debtSettled,
                type: 'DEBIT',
                category: 'RIDE',
                referenceId: ride.id,
              },
            });
          }
        }
      }

      await tx.riderProfile.updateMany({
        where: { userId: req.user!.sub },
        data: { totalTrips: { increment: 1 } },
      });

      return completed;
    });

    emitToTrip(ride.id, 'ride:status', { rideId: ride.id, status: 'COMPLETED', finalFare });
    emitToAdmin('ride:completed', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

riderRouter.post(
  '/trips/:id/rate-customer',
  validateBody(z.object({ rating: z.number().int().min(1).max(5), feedback: z.string().max(300).optional() })),
  async (req, res, next) => {
    try {
      const ride = await prisma.ride.findFirst({
        where: { id: String(req.params.id), riderId: req.user!.sub },
      });
      if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
      const updated = await prisma.ride.update({
        where: { id: ride.id },
        data: {
          customerRating: req.body.rating,
          customerFeedback: req.body.feedback,
        },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

riderRouter.get('/trips/active', async (req, res, next) => {
  try {
    const ride = await prisma.ride.findFirst({
      where: {
        riderId: req.user!.sub,
        status: { in: ['ACCEPTED', 'ARRIVED', 'ON_TRIP'] },
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
      },
    });
    res.json({ success: true, data: ride });
  } catch (err) {
    next(err);
  }
});

riderRouter.get('/trips', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 30, 50);
    const rides = await prisma.ride.findMany({
      where: { riderId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        customer: { select: { id: true, name: true, phone: true } },
      },
    });
    res.json({ success: true, data: rides });
  } catch (err) {
    next(err);
  }
});

riderRouter.get('/earnings', async (req, res, next) => {
  try {
    const period = String(req.query.period || 'Daily');
    const now = new Date();
    const startDate = new Date(now);
    if (period === 'Weekly') startDate.setDate(now.getDate() - 7);
    else if (period === 'Monthly') startDate.setDate(now.getDate() - 30);
    else startDate.setHours(0, 0, 0, 0);

    const completedRides = await prisma.ride.findMany({
      where: {
        riderId: req.user!.sub,
        status: 'COMPLETED',
        completedAt: { gte: startDate },
      },
    });

    const gross = completedRides.reduce((acc, r) => acc + Number(r.finalFare ?? r.estimatedFare), 0);
    const commission = Math.round(gross * 0.15);
    const net = Math.max(0, gross - commission);

    res.json({
      success: true,
      data: { period, trips: completedRides.length, gross, commission, net },
    });
  } catch (err) {
    next(err);
  }
});

riderRouter.post('/payouts/request', validateBody(payoutSchema), async (req, res, next) => {
  try {
    const { amount, method, destination } = req.body as z.infer<typeof payoutSchema>;
    const profile = await ensureRiderProfile(req.user!.sub);
    const wallet = await prisma.wallet.findUnique({ where: { userId: req.user!.sub } });
    if (!wallet || Number(wallet.balance) < amount) {
      throw new AppError('Insufficient wallet balance for withdrawal', 400, 'INSUFFICIENT_WALLET');
    }

    const payout = await prisma.$transaction(async (tx) => {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: amount } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          title: 'Payout Withdrawal Request',
          subtitle: `${method} • ${destination}`,
          amount,
          type: 'DEBIT',
          category: 'WITHDRAWAL',
        },
      });
      return tx.payoutRequest.create({
        data: {
          riderProfileId: profile.id,
          amount,
          method,
          destination,
          status: 'PENDING',
        },
      });
    });

    emitToAdmin('payout:requested', payout);
    res.status(201).json({ success: true, data: payout });
  } catch (err) {
    next(err);
  }
});
