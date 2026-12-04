# School stores

The paper "Revised Stores Ledger 2024" (one sheet per item) kept in the system.
Teachers ask for stock, the Head or Deputy approves, the stores officer hands it
over, and every receipt and issue is a line in the ledger that cannot be edited.

## Who does what

| Person | Can |
|---|---|
| **Admin (Head or Deputy)** | Approve or turn down requests. See stock, value and every ledger. Add items. Make a teacher the stores officer. |
| **Stores officer** (a teacher the admin chose) | Add items, record goods received, **issue approved requests**, see every ledger. Cannot approve. |
| **Any other teacher** | Ask for stock and follow, or cancel, their own requests. Sees nothing else. |

The person who approves never issues, and the person who issues never approves.
Every account of type `admin` can approve, so give the admin login only to the Head and the Deputy.

## Giving the role

Admin → Teachers → open the teacher → **School Roles** → **Make stores officer**.
Remove it the same way. It sits beside Admissions officer and Guidance officer.

## The flow

1. **Receive** (officer): Stock tab → Receive on an item → quantity, price, date, GRV, LPO, supplier.
   The balance goes up and a Receipt line is written, together, in one step.
2. **Ask** (anyone): Stores Requests → New request → item, quantity, who it is for, what for.
   Status: *Waiting for approval*. Nothing leaves the store.
3. **Approve** (admin): Stores → Requests → Approve, or Turn down (a reason is required).
4. **Issue** (officer): Requests → Issue. The balance goes down and an Issue line is written, together.
5. **Write-off** (damaged, expired, lost): the same path, with Type = Write-off. It also needs approval.

A request can be cancelled by whoever made it (or the admin) until it is issued.
Stock is checked again at the moment of issue, so two approved requests can never take out more than is there.

## Ledger sheet

Stores → Ledger → choose an item. Columns follow the paper sheet: Date, GRV or Stores Requisition,
LPO, Receipt, Issue, Balance, Price, Value. The balance is worked out from the lines, never typed.
**Excel (CSV)** downloads it; **Print** opens a printable copy headed "Republic of Zambia — Stores Ledger Sheet".
If an item's balance ever disagrees with its own ledger, a warning shows at the top.

## Where things are

| What | File |
|---|---|
| Types and collection names | `client/types/stores.ts` |
| The rules of arithmetic (no Firestore): balances, validation, ledger, CSV | `client/services/storesPlan.ts` (+ `.spec.ts`) |
| Reading and writing Firestore, the role, requisitions | `client/services/storesService.ts` (+ `.spec.ts`) |
| CSV download and print | `client/services/storesExport.ts` |
| Is this teacher the stores officer? | `client/hooks/useStoresOfficer.ts` |
| Screens | `client/components/stores/` — `StoresWorkspace` (tabs), `StockTab`, `RequestsTab`, `LedgerTab`, `storesUi` |
| Pages | `client/pages/admin/Stores.tsx`, `client/pages/teacher/Stores.tsx` |
| Menu items | `client/components/DashboardLayout.tsx` |
| Routes | `client/App.tsx` (`/dashboard/admin/stores`, `/dashboard/teacher/stores`) |
| The role button | `client/components/admissions/TeacherRolesSection.tsx` |
| Security rules | `firestore.rules` → "SCHOOL STORES" |
| Rules tests (need the emulator) | `firestore-tests/stores.rules.emulator.ts` |

## Firestore collections

- `staff_roles/{teacherId}__stores-officer` — the role
- `stores_items/{id}` — an item and its balance (`onHand`, `lastPrice`)
- `stores_movements/{id}` — ledger lines; written once, **never edited or deleted** (a mistake is put right with a new line)
- `stores_requisitions/{id}` — requests (`pending → approved → issued`, or `rejected` / `cancelled`)
- `stores_counters/{year}` — `{ seq }`, numbers the requests REQ-2026-0001, 0002…

## Not built yet

- Importing the six 2024 Excel ledgers (the workbooks have blank units, wrongly named tabs and duplicated items; they need a review step).
- Reports: monthly movement, stock-take and variance, consumption per department.
- Routine daily issues (e.g. mealie meal every day) each need a request; a standing approval would be a later addition.

## Going live

1. Run `push-stores.bat` (tests, commit, push; Hostinger then pulls it).
2. Run `deploy-firestore-rules.bat` **before** opening the new pages. Until the rules are deployed,
   the Stores pages cannot read or write.
3. Admin → Teachers → make the stores officer. Admin → Stores → add items; the officer records the opening stock as receipts.
