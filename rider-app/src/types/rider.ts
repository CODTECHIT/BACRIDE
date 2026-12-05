export interface RiderProfileData {
  id: string;
  userId: string;
  vehicleType: string;
  vehicleNumber: string | null;
  vehicleModel: string | null;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isOnline: boolean;
  acceptsRide: boolean;
  acceptsParcel: boolean;
  rating: number;
  totalTrips: number;
  upiId?: string | null;
  bankAccount?: string | null;
  ifscCode?: string | null;
  bankName?: string | null;
  branchName?: string | null;
  accountHolderName?: string | null;
  nomineeName?: string | null;
  nomineeRelation?: string | null;
  nomineePhone?: string | null;
  onboardingSubmitted?: boolean;
  approvalBannerDismissed?: boolean;
  documents?: {
    id: string;
    docType: string;
    s3Key: string;
    status: string;
    rejectionNote?: string | null;
  }[];
}

export interface TripOfferData {
  rideId: string;
  bookingCode: string;
  vehicleType: string;
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropAddress: string;
  dropLat: number;
  dropLng: number;
  distanceKm: number;
  estimatedFare: number;
  distanceToPickupKm?: number;
}

export interface ActiveRiderTrip {
  id: string;
  bookingCode: string;
  vehicleType: string;
  status: 'ACCEPTED' | 'ARRIVED' | 'ON_TRIP' | 'COMPLETED' | 'CANCELLED';
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  dropAddress: string;
  dropLat: number;
  dropLng: number;
  distanceKm: number;
  estimatedFare: number | string;
  finalFare?: number | string | null;
  customer?: {
    id: string;
    name: string | null;
    phone: string | null;
  } | null;
}

export interface DailyEarningsSummary {
  period: string;
  trips: number;
  gross: number;
  commission: number;
  net: number;
}
