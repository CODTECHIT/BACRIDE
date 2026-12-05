import { ParcelVehicle, PrismaClient, VehicleCategory } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const fareConfigs = [
    {
      vehicleType: VehicleCategory.BIKE,
      displayName: 'Bike',
      etaLabel: '~ 2 min away',
      tagline: 'Fastest',
      imageAsset: 'assets/bike.png',
      badge: null,
      baseFare: 20,
      perKmRate: 8,
      perMinRate: 1,
      minFare: 35,
    },
    {
      vehicleType: VehicleCategory.SCOOTY,
      displayName: 'Scooty',
      etaLabel: '~ 2 min away',
      tagline: 'Comfortable',
      imageAsset: 'assets/scooty.png',
      badge: null,
      baseFare: 20,
      perKmRate: 7.5,
      perMinRate: 1,
      minFare: 35,
    },
    {
      vehicleType: VehicleCategory.BIKE_LITE,
      displayName: 'Bike Lite',
      etaLabel: '~ 3 min away',
      tagline: 'Saver',
      imageAsset: 'assets/bike_on_discount.png',
      badge: '15% OFF',
      baseFare: 15,
      perKmRate: 6.5,
      perMinRate: 0.75,
      minFare: 30,
    },
    {
      vehicleType: VehicleCategory.AUTO,
      displayName: 'Auto',
      etaLabel: '~ 4 min away',
      tagline: 'Doorstep',
      imageAsset: 'assets/auto.png',
      badge: null,
      baseFare: 35,
      perKmRate: 13,
      perMinRate: 1.5,
      minFare: 55,
    },
    {
      vehicleType: VehicleCategory.SHARED_AUTO,
      displayName: 'Shared Auto',
      etaLabel: '~ 4 min away',
      tagline: 'Pool',
      imageAsset: 'assets/auto_for_3people.png',
      badge: 'POOL',
      baseFare: 20,
      perKmRate: 5,
      perMinRate: 0.5,
      minFare: 35,
    },
    {
      vehicleType: VehicleCategory.CAB_NON_AC,
      displayName: 'Cab Non AC',
      etaLabel: '~ 5 min away',
      tagline: 'Economical',
      imageAsset: 'assets/car.png',
      badge: null,
      baseFare: 55,
      perKmRate: 16,
      perMinRate: 2,
      minFare: 95,
    },
    {
      vehicleType: VehicleCategory.CAB_PREMIUM,
      displayName: 'Cab Premium AC',
      etaLabel: '~ 6 min away',
      tagline: 'Top Rated',
      imageAsset: 'assets/ac_car.png',
      badge: 'AC',
      baseFare: 75,
      perKmRate: 20,
      perMinRate: 2.5,
      minFare: 130,
    },
  ];

  for (const cfg of fareConfigs) {
    await prisma.fareConfig.upsert({
      where: { vehicleType: cfg.vehicleType },
      update: cfg,
      create: cfg,
    });
  }

  const parcelFareConfigs = [
    {
      vehicleType: ParcelVehicle.BIKE,
      displayName: 'Bike Parcel',
      baseFare: 35,
      perKmRate: 9,
      minFare: 45,
      weightSurcharge1to2kg: 20,
      weightSurcharge2to5kg: 45,
      weightSurcharge5to10kg: 85,
      weightSurcharge10Plus: 140,
    },
    {
      vehicleType: ParcelVehicle.AUTO,
      displayName: 'Auto Parcel',
      baseFare: 65,
      perKmRate: 13,
      minFare: 80,
      weightSurcharge1to2kg: 25,
      weightSurcharge2to5kg: 55,
      weightSurcharge5to10kg: 95,
      weightSurcharge10Plus: 150,
    },
    {
      vehicleType: ParcelVehicle.CAB,
      displayName: 'Cab Parcel',
      baseFare: 110,
      perKmRate: 18,
      minFare: 130,
      weightSurcharge1to2kg: 30,
      weightSurcharge2to5kg: 65,
      weightSurcharge5to10kg: 110,
      weightSurcharge10Plus: 180,
    },
  ];

  for (const pcfg of parcelFareConfigs) {
    await prisma.parcelFareConfig.upsert({
      where: { vehicleType: pcfg.vehicleType },
      update: pcfg,
      create: pcfg,
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'BACRIDE50' },
    update: {},
    create: {
      code: 'BACRIDE50',
      title: '50% off up to ₹40 on your ride',
      discountPct: 50,
      maxDiscount: 40,
      minFare: 40,
      isActive: true,
    },
  });

  const existingCorridors = await prisma.autoPoolCorridor.count();
  if (existingCorridors === 0) {
    await prisma.autoPoolCorridor.createMany({
      data: [
        {
          name: 'Madhapur → Gachibowli IT Corridor',
          pickupArea: 'Madhapur Metro Station',
          pickupLat: 17.4375,
          pickupLng: 78.3982,
          dropArea: 'Gachibowli Circle (DLF Cybercity)',
          dropLat: 17.4401,
          dropLng: 78.3489,
          pricePerSeat: 35,
          frequencyMins: 6,
        },
        {
          name: 'Kukatpally → Hitech City Express',
          pickupArea: 'KPHB Metro Station',
          pickupLat: 17.4933,
          pickupLng: 78.4014,
          dropArea: 'Mindspace IT Park',
          dropLat: 17.4435,
          dropLng: 78.3772,
          pricePerSeat: 40,
          frequencyMins: 8,
        },
        {
          name: 'Ameerpet → Banjara Hills Shuttle',
          pickupArea: 'Ameerpet Metro Hub',
          pickupLat: 17.4375,
          pickupLng: 78.4483,
          dropArea: 'Road No. 12 Banjara Hills',
          dropLat: 17.4126,
          dropLng: 78.4398,
          pricePerSeat: 30,
          frequencyMins: 10,
        },
      ],
    });
  }

  console.log('✅ Bacride database seeded successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
