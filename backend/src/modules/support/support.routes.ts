import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { emitToAdmin } from '../../services/socket.js';
import { generateCode } from '../../utils/geo.js';

export const supportRouter = Router();
supportRouter.use(requireAuth);

const ticketSchema = z.object({
  category: z.string().min(2).max(60),
  subject: z.string().min(3).max(150),
  message: z.string().min(5).max(2000),
});

const sosSchema = z.object({
  rideId: z.string().optional(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  address: z.string().optional(),
  notes: z.string().max(500).optional(),
});

supportRouter.get('/tickets', async (req, res, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.user!.sub },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: tickets });
  } catch (err) {
    next(err);
  }
});

supportRouter.post('/tickets', validateBody(ticketSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof ticketSchema>;
    const ticket = await prisma.supportTicket.create({
      data: {
        ticketCode: generateCode('TKT-'),
        userId: req.user!.sub,
        ...body,
      },
    });
    emitToAdmin('ticket:new', ticket);
    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    next(err);
  }
});

supportRouter.post('/sos', validateBody(sosSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof sosSchema>;
    const alert = await prisma.sosAlert.create({
      data: {
        userId: req.user!.sub,
        rideId: body.rideId,
        lat: body.lat,
        lng: body.lng,
        address: body.address,
        notes: body.notes,
        status: 'ACTIVE',
      },
    });

    emitToAdmin('sos:alert', alert);
    res.status(201).json({ success: true, data: alert });
  } catch (err) {
    next(err);
  }
});
