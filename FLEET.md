# Transport log books (school vehicle and genset)

The paper Ministry of Education **Log Book** (journey, speedo, fuel received, service
record), kept in the system. One vehicle and one genset to start; more can be added.

## Who does what

| Person | Can |
|---|---|
| **Transport officer** (a teacher the admin chose) | Add the vehicle or genset, then enter journeys, fuel coupons and services **on behalf of the driver**. Print the log book. |
| **Admin (Head or Deputy)** | Read everything. **Void** a wrong line, with a reason. Make a teacher the transport officer. |
| **Anyone else** | Nothing. The Transport menu does not appear. |

## Giving the role

Admin → Teachers → open the teacher → **School Roles** → **Make transport officer**.

## Entering the log

1. **Vehicles & gensets** tab (once): kind, name and type, GRZ number (vehicles), the
   meter reading as it is now, and optionally "service every" (km, or hours for a genset).
2. **Log book** tab: date, purpose, from, to, driver, authorising officer, start, finish.
   K/M is worked out (finish − start). The start is filled from the last finish.
   - The meter cannot go back: a start below the last finish is refused.
   - A start above the last finish is allowed but shows an amber **gap** line ("30 km not
     recorded"), so unrecorded driving cannot hide.
   - A genset uses hours and "reason for running" instead of from/to.
3. **Fuel** tab: coupon number, litres, optional amount, station, meter reading, "tank
   filled full". A coupon number can be used once. With two full-tank fills that have meter
   readings the system works out **km per litre** (vehicle) or **litres per hour** (genset).
4. **Service** tab: oil change, filter, greasing... with details and the meter reading.
   If "service every" is set, the header shows *Service not due / due soon / overdue*.

"Authorising officer" is typed (with Head Teacher and Deputy Head Teacher suggested): a
teacher account cannot list the admin accounts.

## Mistakes

Nothing is edited or deleted. The Head or Deputy clicks **Void**, gives a reason, and the
line stays on the sheet crossed out and drops out of the totals. A voided journey frees its
meter range, so the officer can enter the right one.

## Printing

**Print log book** gives the paper layout: Ministry of Education heading, the vehicle name
and GRZ, then Date / Purpose / From / To / Driver's name / Authorizing officer / Speedo
(Start, Finish, K/M) / Fuel received (tank full/used) / Service record. The day's fuel and
service sit beside that day's journey. **Excel (CSV)** gives the same rows.

## Files

| File | What it is |
|---|---|
| `client/types/fleet.ts` | Types, collection names, the role name |
| `client/services/fleetPlan.ts` | The rules: meter check, gaps, consumption, service due, sheet rows (`fleetPlan.spec.ts`) |
| `client/services/fleetService.ts` | Reads and writes Firestore, the role, voiding (`fleetService.spec.ts`) |
| `client/services/fleetExport.ts` | Print layout and CSV |
| `client/hooks/useTransportOfficer.ts` | Is this teacher the transport officer? |
| `client/components/fleet/` | `FleetWorkspace` and its tabs: `LogTab`, `FuelTab`, `ServiceTab`, `AssetsTab` |
| `client/pages/admin/Transport.tsx`, `client/pages/teacher/Transport.tsx` | The two pages |
| `firestore.rules` | `TRANSPORT LOG BOOKS` block |
| `firestore-tests/fleet.rules.emulator.ts` | Rules tests (`pnpm test:rules`) |

## Collections

`staff_roles/{teacherId}__transport-officer`, `fleet_assets`, `fleet_trips`, `fleet_fuel`,
`fleet_services`. **Deploy the Firestore rules before using the pages.**

## Not built yet

- Fuel drawn from the stores (the fuel account is a coupon account, so fuel is recorded by coupon).
- A fuel-account balance (money paid in versus coupons used).
- Expiry dates for insurance, road tax, fitness and driving licence.
- Defect reports.
