import { Router } from 'express';
import { VehicleCategory } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { emitToAdmin, emitToTrip, emitToUser } from '../../services/socket.js';
import { findNearbyRiders } from '../../services/geoMatcher.service.js';
import { fetchGoogleRoute, getTravelModeForVehicle } from '../../services/routes.service.js';
import { AppError } from '../../utils/AppError.js';
import { generateCode, generateStartOtp } from '../../utils/geo.js';

export const ridesRouter = Router();
ridesRouter.use(requireAuth);

const estimateSchema = z.object({
  pickupLat: z.number().min(-90).max(90),
  pickupLng: z.number().min(-180).max(180),
  dropLat: z.number().min(-90).max(90),
  dropLng: z.number().min(-180).max(180),
  couponCode: z.string().optional(),
});

const createRideSchema = z.object({
  vehicleType: z.nativeEnum(VehicleCategory),
  pickupAddress: z.string().min(3),
  pickupLat: z.number().min(-90).max(90),
  pickupLng: z.number().min(-180).max(180),
  dropAddress: z.string().min(3),
  dropLat: z.number().min(-90).max(90),
  dropLng: z.number().min(-180).max(180),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['WALLET', 'CASH', 'UPI']).default('WALLET'),
});

const cancelSchema = z.object({
  reason: z.string().max(255).optional().default('Cancelled by customer'),
});

const rateSchema = z.object({
  rating: z.number().int().min(1).max(5),
  feedback: z.string().max(500).optional(),
});

function computeFare(
  config: {
    baseFare: unknown;
    perKmRate: unknown;
    minFare: unknown;
    surgeMultiplier: unknown;
  },
  distanceKm: number
): number {
  const raw =
    (Number(config.baseFare) + distanceKm * Number(config.perKmRate)) *
    Number(config.surgeMultiplier);
  return Math.max(Number(config.minFare), Math.round(raw));
}

ridesRouter.get('/coupons', async (req, res, next) => {
  try {
    const completedCount = await prisma.ride.count({
      where: { customerId: req.user!.sub, status: 'COMPLETED' },
    });
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
      orderBy: { createdAt: 'desc' },
    });

    const filtered = coupons.filter((c) => !(c.code === 'BACRIDE50' && completedCount > 0));
    res.json({ success: true, data: filtered });
  } catch (err) {
    next(err);
  }
});

ridesRouter.get('/nearby-drivers', async (req, res, next) => {
  try {
    const lat = Number(req.query.lat ?? 17.4435);
    const lng = Number(req.query.lng ?? 78.3772);
    const riders = await findNearbyRiders(lat, lng, 5, 15);
    res.json({ success: true, data: riders });
  } catch (err) {
    next(err);
  }
});

ridesRouter.post('/estimate', validateBody(estimateSchema), async (req, res, next) => {
  try {
    const { pickupLat, pickupLng, dropLat, dropLng, couponCode } = req.body as z.infer<
      typeof estimateSchema
    >;

    const [twoWheelerRoute, driveRoute, configs] = await Promise.all([
      fetchGoogleRoute(pickupLat, pickupLng, dropLat, dropLng, 'TWO_WHEELER'),
      fetchGoogleRoute(pickupLat, pickupLng, dropLat, dropLng, 'DRIVE'),
      prisma.fareConfig.findMany({
        where: { isActive: true },
        orderBy: { baseFare: 'asc' },
      }),
    ]);

    const coupon = couponCode
      ? await prisma.coupon.findFirst({
          where: {
            code: couponCode.toUpperCase(),
            isActive: true,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
        })
      : null;

    const options = configs.map((c) => {
      const mode = getTravelModeForVehicle(c.vehicleType);
      const routeInfo = mode === 'TWO_WHEELER' ? twoWheelerRoute : driveRoute;
      const fare = computeFare(c, routeInfo.distanceKm);
      let discount = 0;
      if (coupon && fare >= Number(coupon.minFare)) {
        discount = Math.min(
          Math.round((fare * coupon.discountPct) / 100),
          Number(coupon.maxDiscount)
        );
      }
      return {
        vehicleType: c.vehicleType,
        travelMode: mode,
        displayName: c.displayName,
        etaLabel: c.etaLabel,
        tagline: c.tagline,
        imageAsset: c.imageAsset,
        badge: c.badge,
        originalFare: fare,
        discount,
        finalFare: Math.max(0, fare - discount),
        distanceKm: routeInfo.distanceKm,
        durationMin: routeInfo.durationMin,
      };
    });

    res.json({
      success: true,
      data: {
        twoWheelerDistanceKm: twoWheelerRoute.distanceKm,
        driveDistanceKm: driveRoute.distanceKm,
        distanceKm: driveRoute.distanceKm,
        durationMin: driveRoute.durationMin,
        couponApplied: coupon ? coupon.code : null,
        options,
      },
    });
  } catch (err) {
    next(err);
  }
});

ridesRouter.post('/', validateBody(createRideSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createRideSchema>;
    const config = await prisma.fareConfig.findUnique({
      where: { vehicleType: body.vehicleType },
    });
    if (!config || !config.isActive) {
      throw new AppError('Selected vehicle category is unavailable', 400, 'VEHICLE_UNAVAILABLE');
    }

    const travelMode = getTravelModeForVehicle(body.vehicleType);
    const { distanceKm, durationMin } = await fetchGoogleRoute(
      body.pickupLat,
      body.pickupLng,
      body.dropLat,
      body.dropLng,
      travelMode
    );

    const estimatedFare = computeFare(config, distanceKm);
    let discountAmount = 0;
    let appliedCoupon: string | null = null;

    if (body.couponCode) {
      const normalizedCode = body.couponCode.toUpperCase();
      if (normalizedCode === 'BACRIDE50') {
        const completedCount = await prisma.ride.count({
          where: { customerId: req.user!.sub, status: 'COMPLETED' },
        });
        if (completedCount > 0) {
          throw new AppError('BACRIDE50 is valid only on your first ride', 400, 'FIRST_RIDE_ONLY');
        }
      }

      const coupon = await prisma.coupon.findFirst({
        where: {
          code: normalizedCode,
          isActive: true,
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
      });
      if (!coupon) throw new AppError('Invalid or expired coupon code', 400, 'INVALID_COUPON');
      if (estimatedFare >= Number(coupon.minFare)) {
        discountAmount = Math.min(
          Math.round((estimatedFare * coupon.discountPct) / 100),
          Number(coupon.maxDiscount)
        );
        appliedCoupon = coupon.code;
      }
    }

    const netFare = Math.max(0, estimatedFare - discountAmount);

    let customer = await prisma.user.findUnique({
      where: { id: req.user!.sub },
      select: { id: true, rideOtp: true },
    });
    let customerOtp = customer?.rideOtp;
    if (!customerOtp) {
      customerOtp = generateStartOtp();
      await prisma.user.update({
        where: { id: req.user!.sub },
        data: { rideOtp: customerOtp },
      });
    }

    const ride = await prisma.ride.create({
      data: {
        bookingCode: generateCode('BR'),
        customerId: req.user!.sub,
        vehicleType: body.vehicleType,
        pickupAddress: body.pickupAddress,
        pickupLat: body.pickupLat,
        pickupLng: body.pickupLng,
        dropAddress: body.dropAddress,
        dropLat: body.dropLat,
        dropLng: body.dropLng,
        distanceKm,
        durationMin,
        estimatedFare: netFare,
        discountAmount,
        couponCode: appliedCoupon,
        paymentMethod: body.paymentMethod,
        startOtp: customerOtp,
        status: 'SEARCHING',
      },
    });

    emitToAdmin('ride:new', ride);

    const nearbyRiders = await findNearbyRiders(body.pickupLat, body.pickupLng, 5, 10);
    for (const r of nearbyRiders) {
      emitToUser(r.riderId, 'trip:offer', {
        rideId: ride.id,
        bookingCode: ride.bookingCode,
        vehicleType: ride.vehicleType,
        pickupAddress: ride.pickupAddress,
        pickupLat: ride.pickupLat,
        pickupLng: ride.pickupLng,
        dropAddress: ride.dropAddress,
        dropLat: ride.dropLat,
        dropLng: ride.dropLng,
        distanceKm: ride.distanceKm,
        estimatedFare: Number(ride.estimatedFare),
        distanceToPickupKm: r.distanceKm,
      });
    }

    res.status(201).json({
      success: true,
      data: {
        ...ride,
        nearbyRidersNotified: nearbyRiders.length,
      },
    });
  } catch (err) {
    next(err);
  }
});

ridesRouter.get('/active', async (req, res, next) => {
  try {
    const ride = await prisma.ride.findFirst({
      where: {
        customerId: req.user!.sub,
        status: { in: ['SEARCHING', 'ACCEPTED', 'ARRIVED', 'ON_TRIP'] },
      },
      orderBy: { createdAt: 'desc' },
      include: {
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
    res.json({ success: true, data: ride });
  } catch (err) {
    next(err);
  }
});

ridesRouter.get('/history', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 20, 50);
    const rides = await prisma.ride.findMany({
      where: { customerId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    res.json({ success: true, data: rides });
  } catch (err) {
    next(err);
  }
});

ridesRouter.get('/:id', async (req, res, next) => {
  try {
    const ride = await prisma.ride.findFirst({
      where: { id: req.params.id, customerId: req.user!.sub },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            riderProfile: true,
          },
        },
      },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    res.json({ success: true, data: ride });
  } catch (err) {
    next(err);
  }
});

ridesRouter.post('/:id/cancel', validateBody(cancelSchema), async (req, res, next) => {
  try {
    const { reason } = req.body as z.infer<typeof cancelSchema>;
    const ride = await prisma.ride.findFirst({
      where: { id: String(req.params.id), customerId: req.user!.sub },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    if (ride.status === 'ON_TRIP' || ride.status === 'COMPLETED' || ride.status === 'CANCELLED') {
      throw new AppError(`Cannot cancel ride in ${ride.status} status`, 400, 'INVALID_STATE');
    }

    let cancellationFee = 0;

    if (ride.status === 'ARRIVED' && ride.riderId) {
      const config = await prisma.fareConfig.findUnique({
        where: { vehicleType: ride.vehicleType },
      });
      const travelKm = ride.riderTravelKm ?? 1;
      const perKm = Number(config?.perKmRate ?? 10);
      const minPenalty = Number(config?.minFare ?? 25);
      cancellationFee = Math.max(minPenalty, Math.round(travelKm * perKm));
    }

    const updated = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.ride.update({
        where: { id: ride.id },
        data: {
          status: 'CANCELLED',
          cancelReason: reason,
          cancellationFee: cancellationFee > 0 ? cancellationFee : null,
          cancelledAt: new Date(),
        },
      });

      if (cancellationFee > 0 && ride.riderId) {
        const customerWallet = await tx.wallet.findUnique({ where: { userId: ride.customerId } });
        if (customerWallet) {
          await tx.wallet.update({
            where: { id: customerWallet.id },
            data: { balance: { decrement: cancellationFee } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: customerWallet.id,
              title: `Cancellation Fee #${ride.bookingCode}`,
              subtitle: 'Cancelled after rider arrival',
              amount: cancellationFee,
              type: 'DEBIT',
              category: 'RIDE',
              referenceId: ride.id,
            },
          });
        }

        const riderWallet = await tx.wallet.findUnique({ where: { userId: ride.riderId } });
        if (riderWallet) {
          await tx.wallet.update({
            where: { id: riderWallet.id },
            data: { balance: { increment: cancellationFee } },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: riderWallet.id,
              title: `Cancellation Compensation #${ride.bookingCode}`,
              subtitle: 'Customer cancelled after arrival',
              amount: cancellationFee,
              type: 'CREDIT',
              category: 'RIDE',
              referenceId: ride.id,
            },
          });
        }
      }

      return cancelled;
    });

    emitToTrip(ride.id, 'ride:status', {
      rideId: ride.id,
      status: 'CANCELLED',
      reason,
      cancellationFee,
    });
    emitToAdmin('ride:cancelled', updated);
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});

ridesRouter.post('/:id/rate', validateBody(rateSchema), async (req, res, next) => {
  try {
    const { rating, feedback } = req.body as z.infer<typeof rateSchema>;
    const ride = await prisma.ride.findFirst({
      where: { id: String(req.params.id), customerId: req.user!.sub },
    });
    if (!ride) throw new AppError('Ride not found', 404, 'NOT_FOUND');
    if (ride.status !== 'COMPLETED') {
      throw new AppError('You can only rate a completed ride', 400, 'INVALID_STATE');
    }

    const updated = await prisma.ride.update({
      where: { id: ride.id },
      data: { rating, feedback },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});
