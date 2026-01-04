import { Location } from './user';

export interface PricingBase {
  AT: number;  // Price for automatic transmission
  MT: number;  // Price for manual transmission
}

export interface LocationPricing extends PricingBase {
  location: Location;
}

export interface InstructorPricing {
  base: PricingBase;  // Base pricing for all locations
  perLocation?: LocationPricing[];  // Optional per-location pricing
}
