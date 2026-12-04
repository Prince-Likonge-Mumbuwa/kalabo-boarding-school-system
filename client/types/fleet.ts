// @/types/fleet.ts
//
// Vehicle and genset log books (the paper "Log Book": journey, speedo, fuel
// received, service record), kept in the system.
//
//   staff_roles/{teacherId}__transport-officer   who fills the log (admin sets)
//   fleet_assets/{id}      a vehicle or a genset
//   fleet_trips/{id}       one journey (vehicle) or one run (genset)
//   fleet_fuel/{id}        fuel received on a coupon
//   fleet_services/{id}    a service: oil, filter, greasing...
// Lines are never edited or deleted. A mistake is voided by the Head or
// Deputy, with a reason, and stays visible.

/** `staff_roles/{teacherId}__transport-officer` */
export const TRANSPORT_OFFICER_ROLE = 'transport-officer';

export const FLEET_ASSETS = 'fleet_assets';
export const FLEET_TRIPS = 'fleet_trips';
export const FLEET_FUEL = 'fleet_fuel';
export const FLEET_SERVICES = 'fleet_services';

export type FleetKind = 'vehicle' | 'genset';
/** A vehicle is read in kilometres, a genset in running hours. */
export type MeterUnit = 'km' | 'hours';

export interface FleetAsset {
  id: string;
  kind: FleetKind;
  name: string;            // "Toyota Hilux, double cab"
  regNo?: string;          // GRZ number (vehicles)
  meter: MeterUnit;
  openingReading: number;  // meter when it went on the system
  serviceEvery?: number;   // km or hours between services
  active: boolean;
  createdAt?: Date;
}

interface Voidable {
  voided?: boolean;
  voidReason?: string;
  voidedByName?: string;
}

export interface FleetTrip extends Voidable {
  id: string;
  assetId: string;
  date: string;            // yyyy-mm-dd
  purpose: string;
  from: string;
  to: string;
  driver: string;
  authorisedBy: string;    // authorising officer
  start: number;
  finish: number;
  distance: number;        // finish - start (km or hours)
  recordedBy: string;
  recordedByName: string;
  createdAt?: Date;
}

export interface FleetFuel extends Voidable {
  id: string;
  assetId: string;
  date: string;
  couponNo: string;
  litres: number;
  amount?: number;         // kwacha on the coupon, if known
  station?: string;
  tankFull: boolean;       // filled to full (used to work out consumption)
  reading?: number;        // meter at the fill
  recordedBy: string;
  recordedByName: string;
  createdAt?: Date;
}

export const SERVICE_TYPES = ['Oil change', 'Oil filter', 'Greasing', 'Air filter', 'Other'] as const;

export interface FleetService extends Voidable {
  id: string;
  assetId: string;
  date: string;
  type: string;
  detail?: string;         // oil used, who did it
  reading?: number;        // meter at the service
  recordedBy: string;
  recordedByName: string;
  createdAt?: Date;
}
