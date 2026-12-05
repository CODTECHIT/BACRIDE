import { Router } from 'express';
import { KycStatus, PayoutStatus, SosStatus, TicketStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { createPresignedReadUrl } from '../../config/s3.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { emitToUser } from '../../services/socket.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRole('ADMIN', 'SUBADMIN'));

adminRouter.get('/dashboard', async (_req, res, next) => {
  try {
    const [totalUsers, totalRiders, totalRides, activeRides, cancelledRides, completedRevenue] =
      await Promise.all([
        prisma.user.count({ where: { role: 'CUSTOMER' } }),
        prisma.user.count({ where: { role: 'RIDER' } }),
        prisma.ride.count(),
        prisma.ride.count({ where: { status: { in: ['SEARCHING', 'ACCEPTED', 'ARRIVED', 'ON_TRIP'] } } }),
        prisma.ride.count({ where: { status: 'CANCELLED' } }),
        prisma.ride.aggregate({
          where: { status: 'COMPLETED' },
          _sum: { finalFare: true },
        }),
      ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalRiders,
        totalRides,
        activeRides,
        cancelledRides,
        revenue: Number(completedRevenue._sum.finalFare ?? 0),
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: 'CUSTOMER' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        status: true,
        createdAt: true,
        wallet: { select: { balance: true } },
        _count: { select: { customerRides: true, customerParcels: true } },
      },
    });
    res.json({ success: true, data: users });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/rides', async (_req, res, next) => {
  try {
    const rides = await prisma.ride.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        customer: { select: { id: true, name: true, email: true, phone: true } },
        rider: { select: { id: true, name: true, phone: true } },
      },
    });
    res.json({ success: true, data: rides });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/tickets', async (_req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true, role: true } },
      },
    });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/tickets/:id',
  validateBody(z.object({ status: z.nativeEnum(TicketStatus) })),
  async (req, res, next) => {
    try {
      const updated = await prisma.supportTicket.update({
        where: { id: String(req.params.id) },
        data: { status: req.body.status },
      });
      emitToUser(updated.userId, 'ticket:updated', updated);
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/sos', async (_req, res, next) => {
  try {
    const alerts = await prisma.sosAlert.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        ride: { select: { bookingCode: true, pickupAddress: true, dropAddress: true } },
      },
    });
    res.json({ success: true, data: alerts });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/sos/:id',
  validateBody(z.object({ status: z.nativeEnum(SosStatus) })),
  async (req, res, next) => {
    try {
      const updated = await prisma.sosAlert.update({
        where: { id: String(req.params.id) },
        data: { status: req.body.status },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/kyc', async (_req, res, next) => {
  try {
    const profiles = await prisma.riderProfile.findMany({
      include: {
        user: { select: { id: true, name: true, phone: true, email: true, createdAt: true } },
        documents: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    const enriched = await Promise.all(
      profiles.map(async (p) => ({
        ...p,
        documents: await Promise.all(
          p.documents.map(async (doc) => ({
            ...doc,
            imageUrl: doc.s3Key ? await createPresignedReadUrl(doc.s3Key) : null,
          }))
        ),
      }))
    );

    res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/kyc/:profileId',
  validateBody(z.object({ status: z.nativeEnum(KycStatus) })),
  async (req, res, next) => {
    try {
      const profileId = String(req.params.profileId);
      const updated = await prisma.$transaction(async (tx) => {
        await tx.kycDocument.updateMany({
          where: { riderProfileId: profileId },
          data: { status: req.body.status },
        });
        return tx.riderProfile.update({
          where: { id: profileId },
          data: { kycStatus: req.body.status },
        });
      });
      emitToUser(updated.userId, 'kyc:status', { status: updated.kycStatus });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);

adminRouter.get('/payouts', async (_req, res, next) => {
  try {
    const payouts = await prisma.payoutRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        riderProfile: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
      },
    });
    res.json({ success: true, data: payouts });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch(
  '/payouts/:id',
  validateBody(z.object({ status: z.nativeEnum(PayoutStatus) })),
  async (req, res, next) => {
    try {
      const updated = await prisma.payoutRequest.update({
        where: { id: String(req.params.id) },
        data: {
          status: req.body.status,
          processedAt: req.body.status === 'PROCESSED' ? new Date() : null,
        },
      });
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
);
