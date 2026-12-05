import { Router } from 'express';
import { ParcelVehicle } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { validateBody } from '../../middleware/validate.js';
import { emitToAdmin, emitToTrip } from '../../services/socket.js';
import {
  cancelParcelOrder,
  createParcelOrder,
  estimateParcelFare,
  getParcelById,
  getParcelHistory,
  listParcelRates,
} from './parcels.service.js';

export const parcelsRouter = Router();
parcelsRouter.use(requireAuth);

const estimateParcelSchema = z.object({
  vehicleType: z.nativeEnum(ParcelVehicle),
  weightBand: z.string().default('1 - 2 kg'),
  pickupLat: z.number().min(-90).max(90),
  pickupLng: z.number().min(-180).max(180),
  dropLat: z.number().min(-90).max(90),
  dropLng: z.number().min(-180).max(180),
});

const createParcelSchema = estimateParcelSchema.extend({
  parcelType: z.string().min(2).max(60),
  senderName: z.string().min(2).max(80),
  senderPhone: z.string().optional(),
  receiverName: z.string().min(2).max(80),
  receiverPhone: z.string().optional(),
  pickupAddress: z.string().min(3),
  dropAddress: z.string().min(3),
  paymentMethod: z.enum(['WALLET', 'CASH', 'UPI']).default('WALLET'),
});

parcelsRouter.get('/rates', async (_req, res, next) => {
  try {
    const rates = await listParcelRates();
    res.json({ success: true, data: rates });
  } catch (err) {
    next(err);
  }
});

parcelsRouter.post('/estimate', validateBody(estimateParcelSchema), async (req, res, next) => {
  try {
    const estimate = await estimateParcelFare(req.body as z.infer<typeof estimateParcelSchema>);
    res.json({ success: true, data: estimate });
  } catch (err) {
    next(err);
  }
});

parcelsRouter.post('/', validateBody(createParcelSchema), async (req, res, next) => {
  try {
    const body = req.body as z.infer<typeof createParcelSchema>;
    const parcel = await createParcelOrder({
      ...body,
      customerId: req.user!.sub,
    });
    emitToAdmin('parcel:new', parcel);
    res.status(201).json({ success: true, data: parcel });
  } catch (err) {
    next(err);
  }
});

parcelsRouter.get('/history', async (req, res, next) => {
  try {
    const parcels = await getParcelHistory(req.user!.sub);
    res.json({ success: true, data: parcels });
  } catch (err) {
    next(err);
  }
});

parcelsRouter.get('/:id', async (req, res, next) => {
  try {
    const parcel = await getParcelById(String(req.params.id), req.user!.sub);
    res.json({ success: true, data: parcel });
  } catch (err) {
    next(err);
  }
});

parcelsRouter.post('/:id/cancel', async (req, res, next) => {
  try {
    const updated = await cancelParcelOrder(
      String(req.params.id),
      req.user!.sub,
      req.body?.reason
    );
    emitToTrip(updated.id, 'parcel:status', { parcelId: updated.id, status: 'CANCELLED' });
    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
});
