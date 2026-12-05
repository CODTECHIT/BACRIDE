import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import { generateCode } from '../../utils/geo.js';

export const autopoolRouter = Router();
autopoolRouter.use(requireAuth);

const bookPoolSchema = z.object({
  corridorId: z.string().optional(),
  pickupArea: z.string().min(2),
  dropArea: z.string().min(2),
  seats: z.number().int().min(1).max(3).default(1),
  paymentMethod: z.enum(['WALLET', 'CASH', 'UPI']).default('WALLET'),
});

autopoolRouter.get('/corridors', async (_req, res, next) => {
  try {
    const corridors = await prisma.autoPoolCorridor.findMany({
      where: { isActive: true },
      orderBy: { pricePerSeat: 'asc' },
    });
    res.json({ success: true, data: corridors });
  } catch (err) {
    next(err);
  }
});

autopoolRouter.post('/book', validateBody(bookPoolSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof bookPoolSchema>;
    let pricePerSeat = 35;

    if (body.corridorId) {
      const corridor = await prisma.autoPoolCorridor.findUnique({
        where: { id: body.corridorId },
      });
      if (!corridor || !corridor.isActive) {
        throw new AppError('Auto Pool corridor unavailable', 404, 'NOT_FOUND');
      }
      pricePerSeat = Number(corridor.pricePerSeat);
    }

    const totalFare = pricePerSeat * body.seats;

    const booking = await prisma.autoPoolBooking.create({
      data: {
        bookingCode: generateCode('AP'),
        customerId: req.user!.sub,
        corridorId: body.corridorId,
        pickupArea: body.pickupArea,
        dropArea: body.dropArea,
        seats: body.seats,
        pricePerSeat,
        totalFare,
        paymentMethod: body.paymentMethod,
        status: 'SEARCHING',
      },
    });

    res.status(201).json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
});

autopoolRouter.get('/bookings', async (req, res, next) => {
  try {
    const bookings = await prisma.autoPoolBooking.findMany({
      where: { customerId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ success: true, data: bookings });
  } catch (err) {
    next(err);
  }
});

autopoolRouter.post('/bookings/:id/cancel', async (req, res, next) => {
  try {
    const booking = await prisma.autoPoolBooking.findFirst({
      where: { id: req.params.id, customerId: req.user!.sub },
    });
    if (!booking) throw new AppError('Booking not found', 404, 'NOT_FOUND');
    if (booking.status === 'COMPLETED' || booking.status === 'CANCELLED') {
      throw new AppError(`Cannot cancel booking in ${booking.status} status`, 400, 'INVALID_STATE');
    }

    const updated = await prisma.autoPoolBooking.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED' },
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});
