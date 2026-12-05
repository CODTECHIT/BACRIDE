import type { ParcelVehicle } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { createPresignedReadUrl } from '../../config/s3.js';
import { fetchGoogleRoute, getTravelModeForVehicle } from '../../services/routes.service.js';
import { AppError } from '../../utils/AppError.js';
import { generateCode } from '../../utils/geo.js';

export interface ParcelEstimateInput {
  vehicleType: ParcelVehicle;
  weightBand: string;
  pickupLat: number;
  pickupLng: number;
  dropLat: number;
  dropLng: number;
}

export interface CreateParcelInput extends ParcelEstimateInput {
  customerId: string;
  parcelType: string;
  senderName: string;
  senderPhone?: string;
  receiverName: string;
  receiverPhone?: string;
  pickupAddress: string;
  dropAddress: string;
  paymentMethod: 'WALLET' | 'CASH' | 'UPI';
}

function getWeightSurcharge(
  config: {
    weightSurcharge1to2kg: unknown;
    weightSurcharge2to5kg: unknown;
    weightSurcharge5to10kg: unknown;
    weightSurcharge10Plus: unknown;
  },
  weightBand: string
): number {
  switch (weightBand) {
    case 'Up to 1 kg':
      return 0;
    case '1 - 2 kg':
      return Number(config.weightSurcharge1to2kg);
    case '2 - 5 kg':
      return Number(config.weightSurcharge2to5kg);
    case '5 - 10 kg':
      return Number(config.weightSurcharge5to10kg);
    case '10+ kg':
      return Number(config.weightSurcharge10Plus);
    default:
      return Number(config.weightSurcharge1to2kg);
  }
}

export async function listParcelRates() {
  const configs = await prisma.parcelFareConfig.findMany({
    where: { isActive: true },
    orderBy: { baseFare: 'asc' },
  });
  return configs.map((c) => ({
    vehicleType: c.vehicleType,
    displayName: c.displayName,
    baseFare: Number(c.baseFare),
    perKmRate: Number(c.perKmRate),
    minFare: Number(c.minFare),
  }));
}

export async function estimateParcelFare(input: ParcelEstimateInput) {
  const config = await prisma.parcelFareConfig.findUnique({
    where: { vehicleType: input.vehicleType },
  });
  if (!config || !config.isActive) {
    throw new AppError('Selected parcel vehicle is unavailable', 400, 'VEHICLE_UNAVAILABLE');
  }

  const travelMode = getTravelModeForVehicle(input.vehicleType);
  const { distanceKm, durationMin } = await fetchGoogleRoute(
    input.pickupLat,
    input.pickupLng,
    input.dropLat,
    input.dropLng,
    travelMode
  );

  const surcharge = getWeightSurcharge(config, input.weightBand);
  const raw = Number(config.baseFare) + distanceKm * Number(config.perKmRate) + surcharge;
  const fare = Math.max(Number(config.minFare), Math.round(raw));

  return { fare, distanceKm, durationMin };
}

export async function createParcelOrder(input: CreateParcelInput) {
  const { fare, distanceKm } = await estimateParcelFare(input);

  return prisma.parcel.create({
    data: {
      trackingCode: generateCode('PR'),
      customerId: input.customerId,
      vehicleType: input.vehicleType,
      parcelType: input.parcelType,
      weightBand: input.weightBand,
      senderName: input.senderName,
      senderPhone: input.senderPhone,
      receiverName: input.receiverName,
      receiverPhone: input.receiverPhone,
      pickupAddress: input.pickupAddress,
      pickupLat: input.pickupLat,
      pickupLng: input.pickupLng,
      dropAddress: input.dropAddress,
      dropLat: input.dropLat,
      dropLng: input.dropLng,
      distanceKm,
      fare,
      paymentMethod: input.paymentMethod,
      status: 'SEARCHING',
    },
  });
}

export async function getParcelHistory(customerId: string) {
  return prisma.parcel.findMany({
    where: { customerId },
    orderBy: { createdAt: 'desc' },
    take: 30,
  });
}

export async function getParcelById(id: string, customerId: string) {
  const parcel = await prisma.parcel.findFirst({
    where: { id, customerId },
  });
  if (!parcel) throw new AppError('Parcel not found', 404, 'NOT_FOUND');

  const podUrl = parcel.podS3Key ? await createPresignedReadUrl(parcel.podS3Key) : null;
  return { ...parcel, podUrl };
}

export async function cancelParcelOrder(id: string, customerId: string, reason?: string) {
  const parcel = await prisma.parcel.findFirst({
    where: { id, customerId },
  });
  if (!parcel) throw new AppError('Parcel not found', 404, 'NOT_FOUND');
  if (parcel.status !== 'SEARCHING') {
    throw new AppError(`Cannot cancel parcel in ${parcel.status} status`, 400, 'INVALID_STATE');
  }

  return prisma.parcel.update({
    where: { id: parcel.id },
    data: { status: 'CANCELLED', cancelReason: reason || 'Cancelled by customer' },
  });
}
