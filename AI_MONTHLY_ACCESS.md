# AI tools: paying by the month

Some teachers prefer to pay monthly. Granting access used to record the **term** fee
(ZMW 300) for the whole term every time. Now the superAdmin chooses.

## In the AI console

**Access → Teachers**, for a teacher who is not granted (or is in test mode):

- **Grant term**: records the term fee for the current term, once per term (as before).
- **Grant 1 month**: records the **month fee** and the day it runs to.

A month runs from the day it is paid to the day before the same date next month
(paid 24 Nov, covered until 23 Dec). The month fee starts at **ZMW 100**; change it in
**Finances → Monthly fee**. Entries already recorded keep the amount they had.

## Who is "not paid"

A granted teacher is covered if they have a term fee for the current term **or** a
month that has not run out. Otherwise they appear under **Not paid** in Finances, with
"month ended 23 Dec" when a month has lapsed. There you can record either **term** or
**1 month** with a reference (mobile money, receipt). Teachers paying monthly are listed
under **Paying monthly**, soonest to run out first.

- Paying a month while one is still running continues from the day after it ends.
- A teacher already covered by a term fee is not charged a month on top.
- A teacher who paid a month can still pay the term fee later (it is a full term fee).
- A wrong entry is voided with a reason, as before; it leaves the totals.
- Older entries (no period) are term payments and are unchanged.

## What it does not do

Access is **not switched off** when a month ends. As with terms, the teacher moves to the
Not paid list and you decide: record the next payment or **Withdraw** them. Say if you want
access to stop by itself at the end of a month.

## Files

| File | Change |
|---|---|
| `ai-server/src/services/FinanceService.ts` | `recordGrant(teacher, period)`, month payments with `paidUntil`, month fee, `monthly` list (`FinanceService.spec.ts`) |
| `ai-server/src/routes/superadmin.ts` | `PUT /teachers/:uid` takes `period`; `PUT /finance/month-fee`; payments take `period` |
| `ai-server/src/types.ts` | `period`, `paidUntil`, `monthFee`, `monthly` |
| `client/components/superadmin/AccessTab.tsx` | Grant term / Grant 1 month |
| `client/components/superadmin/FinanceTab.tsx` | Record term / 1 month, Paying monthly, Monthly fee |
| `client/services/aiApi.ts`, `client/types/ai.ts` | the same fields |

**Restart the AI server on the PC after pushing** (`restart-ai-server.bat`), or the console
will not know the monthly option.
