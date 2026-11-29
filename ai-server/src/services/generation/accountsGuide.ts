/**
 * Principles of Accounts teaching guide: what the generator needs to know
 * about each sub-topic of the O Level Principles of Accounts syllabus (CDC
 * 2024, Forms 1–4) to write a good lesson plan, scheme of work, homework,
 * remedial work, learner notes or test, and how ECZ examines it.
 *
 * Built in November 2026 from:
 *   - the syllabus (20 topics, 45 sub-topics, 52 competences; it shares one
 *     book with Commerce, and SyllabusParser reads the part labelled
 *     "Principles of Accounts", pages 39–65);
 *   - the 21 ECZ Principles of Accounts papers in Desktop\paspapers
 *     (Paper 1: 9 papers, 40 multiple-choice questions each;
 *     Paper 2: 12 papers, 2016–2025).
 *   See ACCOUNTS_COMMERCE_STUDY.md in the project folder for the findings.
 *
 * Accounts is a subject of LAYOUTS: a ledger account, a cash book, a trial
 * balance, a statement. A learner earns marks for the right format as much as
 * for the figures. So besides the entries, the guide gives the model the
 * exact Markdown layout of every format (FORMATS below), and accountsCheck.ts
 * re-adds the figures in those tables after the document is written.
 *
 * How it is used: buildUserMessage (prompts.ts) adds a "PRINCIPLES OF ACCOUNTS
 * GUIDE" block to every Accounts prompt; remedialWork.ts adds the sub-topic's
 * common mistakes to a remedial plan.
 *
 * To improve it: edit the wording below and restart the AI server.
 */
import { makeGuide, type GuideEntry } from "./guideKit.js";

type Format = keyof typeof FORMATS;

export interface AccountsEntry extends GuideEntry {
  /** Rules, formulae and the double entry learners must know. */
  facts: string;
  /** The layouts this sub-topic uses (FORMATS below). */
  formats?: Format[];
  /** A classroom activity with real or home-made source documents. */
  activity: string;
  /** Mistakes learners commonly make (for remedial work and "watch out" notes). */
  mistakes: string;
  /** How ECZ examines it, from the 2016–2025 papers. */
  ecz: string;
  /** A real-life Zambian context for hooks and questions. */
  context: string;
}

/**
 * The layouts, as Markdown. Every money column is headed "K" (or Dr K / Cr K),
 * amounts are written with a space between thousands (12 000) and no K inside
 * the column, totals are in bold, and a deduction in a statement is in brackets.
 * accountsCheck.ts reads tables written this way.
 */
export const FORMATS = {
  ledger: `LEDGER ACCOUNT (T-account): a bold title line "**Dr  <Name> Account  Cr**", then one six-column table, debit side on the left, credit side on the right. The balancing figure is "Balance c/d" on the smaller side, the two totals are on the SAME row in bold, and "Balance b/d" comes on the next row on the OPPOSITE side, dated the first day of the next period.
**Dr  Motor Vehicles Account  Cr**
| Date | Details | K | Date | Details | K |
|---|---|--:|---|---|--:|
| 2025 Jan 1 | Balance b/d | 40 000 | 2025 Dec 31 | Balance c/d | 55 000 |
| Mar 4 | Bank | 15 000 | | | |
| | | **55 000** | | | **55 000** |
| 2026 Jan 1 | Balance b/d | 55 000 | | | |`,
  cashBook: `THREE-COLUMN CASH BOOK: one ten-column table, receipts (debit) on the left, payments (credit) on the right, each side with Disc. | Cash | Bank. Discount allowed is on the debit side, discount received on the credit side; the discount columns are only totalled (never balanced). "Contra" (C) entries for cash paid into or drawn from the bank appear on both sides. A two-column cash book drops the Disc. columns; a bank overdraft is a CREDIT balance b/d in the Bank column.
**Dr  Cash Book  Cr**
| Date | Details | Disc. | Cash | Bank | Date | Details | Disc. | Cash | Bank |
|---|---|--:|--:|--:|---|---|--:|--:|--:|
| May 1 | Balance b/d | | 1 200 | 8 500 | May 3 | Purchases | | 800 | |
| May 5 | B. Mwila | 50 | | 950 | May 6 | K. Banda | 30 | | 1 170 |
| | | | | | May 31 | Balance c/d | | 400 | 8 280 |
| | | **50** | **1 200** | **9 450** | | | **30** | **1 200** | **9 450** |
| Jun 1 | Balance b/d | | 400 | 8 280 | | | | | |`,
  dayBook: `DAY BOOK (journal of credit sales, purchases or returns): a heading, then | Date | Details | Inv. No. | Folio | K |, one row per invoice or credit note (the TOTAL value after trade discount; trade discount is never recorded on its own), and the total in bold, posted to the Sales / Purchases / Returns account at the end of the month.`,
  journal: `THE JOURNAL (general journal): | Date | Details | Dr K | Cr K |. The account debited first, the account credited on the next line (indented in words is not needed), then the narration in italics on its own line unless the question says narrations are not required. One entry per transaction; each entry's debits equal its credits.
| Date | Details | Dr K | Cr K |
|---|---|--:|--:|
| Jan 13 | Bad debts | 500 | |
| | P. Khondwani | | 500 |
| | *Being a debt written off as bad* | | |`,
  trialBalance: `TRIAL BALANCE: the heading "<Name> Trial Balance as at <date>" (ECZ gives a mark for the correct heading), then | Details | Dr K | Cr K |. Debit: assets, expenses, purchases, returns inwards, drawings, discount allowed, opening inventory. Credit: capital, liabilities, income, sales, returns outwards, discount received, provisions for depreciation and doubtful debts. A last row "**Totals**" with both totals in bold; they must be equal.
| Details | Dr K | Cr K |
|---|--:|--:|
| Capital | | 50 000 |
| Premises | 40 000 | |
| Cash at bank | 10 000 | |
| **Totals** | **50 000** | **50 000** |`,
  incomeStatement: `STATEMENT OF PROFIT OR LOSS (Income Statement; older papers: Trading, Profit and Loss Account): the heading "<Name> Statement of Profit or Loss for the year ended <date>", then a vertical table | Details | K | K | with inner workings in the first money column and results in the second. Order: Sales less Returns inwards = Net sales (Revenue); Opening inventory + Purchases (less Returns outwards, plus Carriage inwards) − Closing inventory = Cost of sales; Gross profit; add other income (discount received, commission, rent received); less expenses one by one (adjusted for accruals and prepayments, depreciation, bad debts, change in allowance for doubtful debts); Net profit. Deductions in brackets.
| Details | K | K |
|---|--:|--:|
| Sales | | 120 000 |
| Less: Returns inwards | | (2 000) |
| Net sales | | 118 000 |
| Opening inventory | 6 000 | |
| Add: Purchases | 70 000 | |
| | 76 000 | |
| Less: Closing inventory | (8 000) | |
| Cost of sales | | (68 000) |
| **Gross profit** | | **50 000** |`,
  financialPosition: `STATEMENT OF FINANCIAL POSITION (Balance Sheet): the heading "<Name> Statement of Financial Position as at <date>", a vertical table | Details | K | K | K |: Non-current assets (Cost | Accumulated depreciation | Net book value), Current assets (Inventory, Receivables less allowance for doubtful debts, Prepayments, Bank, Cash), Total assets; then Capital (opening capital + net profit − drawings), Non-current liabilities (long-term loan), Current liabilities (Payables, Accruals, Bank overdraft); Total capital and liabilities equal to Total assets. Working capital = current assets − current liabilities.`,
  bankReconciliation: `BANK RECONCILIATION: first the REVISED (updated) CASH BOOK, bank columns only, with the items in the bank statement not yet in the cash book (credit transfers, dividends and interest received on the debit side; bank charges, standing orders, direct debits and dishonoured cheques on the credit side); then the statement: | Details | K | K |: Balance as per revised cash book, add unpresented cheques, less uncredited deposits (lodgements not yet credited), = Balance as per bank statement (or the reverse, starting from the bank statement). An overdraft is shown in brackets or marked O/D.`,
  suspense: `SUSPENSE ACCOUNT: a ledger account (T-account layout above) opened with the trial balance difference (on the side that makes the trial balance agree: if the credit side was short, Suspense starts with a CREDIT balance), then each correcting entry from the journal; it closes with no balance.`,
  controlAccount: `CONTROL ACCOUNT (T-account layout above). Sales ledger (receivables) control: Dr balance b/d, credit sales, dishonoured cheques, interest charged; Cr cash and cheques received, discount allowed, returns inwards, bad debts, contra (set-off), balance c/d. Purchases ledger (payables) control is the mirror: Dr payments, discount received, returns outwards, contra, balance c/d; Cr balance b/d, credit purchases. Cash sales and cash purchases never enter a control account.`,
  depreciation: `DEPRECIATION: three accounts in the T-account layout: the asset account at COST (it never shows depreciation); the Provision (Allowance) for Depreciation account (each year's charge is credited here and debited to the statement of profit or loss), and on a sale the Disposal account (Dr asset at cost; Cr accumulated depreciation of that asset, Cr proceeds; the balancing figure is the profit or loss on disposal). Show each year's calculation as a working: Straight line = (cost − residual value) ÷ years, or % × cost; Reducing balance = % × net book value at the start of the year.`,
  appropriation: `PARTNERSHIP APPROPRIATION: under the statement of profit or loss, | Details | K | K |: Net profit, add interest on drawings, less interest on capital (each partner), less partners' salaries, = residual profit, shared in the profit-sharing ratio (each partner's share). Then each partner's CURRENT ACCOUNT in columnar T-account form (| Details | Partner A K | Partner B K | Details | Partner A K | Partner B K |): Dr drawings, interest on drawings, (share of loss), balance c/d; Cr balance b/d, interest on capital, salary, share of profit.`,
  club: `CLUB ACCOUNTS: (1) Statement of Affairs at the start to find the ACCUMULATED FUND (assets − liabilities); (2) Receipts and Payments Account: a summary of the cash book (T-account layout), opening and closing cash or bank balance; (3) Subscriptions Account (T-account): Dr arrears b/d, Income and Expenditure (subscriptions for the year, balancing figure), advance c/d; Cr advance b/d, Cash, arrears c/d; (4) Bar or Refreshments Trading Account for the profit on trading; (5) Income and Expenditure Account | Details | K | K | ending in a SURPLUS or DEFICIT (never "profit"); (6) Statement of Financial Position with the Accumulated Fund + surplus.`,
  incompleteRecords: `INCOMPLETE RECORDS: (1) Statement of Affairs at the start and at the end (| Details | K | K |: assets − liabilities = capital); net worth method: Profit = closing capital − opening capital + drawings − capital introduced; (2) conversion method: find credit sales from a total receivables account (closing receivables + cash received − opening receivables) and credit purchases from a total payables account, then prepare the statements in the usual layout.`,
  manufacturing: `MANUFACTURING ACCOUNT: the heading "<Name> Manufacturing Account for the year ended …", | Details | K | K |: Opening inventory of raw materials + Purchases of raw materials (+ carriage inwards) − Closing inventory of raw materials = Cost of raw materials consumed; + Direct labour + Direct expenses (royalties) = PRIME COST; + Factory overheads one by one (indirect labour, factory rent and power, depreciation of machinery) = total factory cost; + Opening work in progress − Closing work in progress = COST OF PRODUCTION, transferred to the statement of profit or loss, where cost of sales uses finished goods inventories. No manufacturing profit at O Level.`,
} as const;

export const ACCOUNTS_ENTRIES: AccountsEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  {
    code: "1.1.1", name: "Introduction to Principles of Accounts",
    facts: "Accounting: recording, classifying, summarising and interpreting financial information. Book-keeping is only the recording part. Careers: accountant, accounts clerk, cashier, auditor (internal: employed by the organisation; external: from outside), finance manager, bursar, book-keeper.",
    activity: "Interview a school bursar or a shop owner on what records they keep and why; groups list the records found (receipt books, invoices, cash book).",
    mistakes: "Treating book-keeping and accounting as the same thing; confusing an internal auditor with an external auditor.",
    ecz: "Paper 1 opens with it most years: which job is NOT an accounting career (office clerk, architect), what an internal auditor does.",
    context: "The school bursar's office, a Shoprite cashier, a ZICA-registered accountant in Mongu, an auditor from the Auditor General's office.",
  },
  {
    code: "1.1.2", name: "Users of Accounting Information",
    facts: "Internal users: owners, shareholders, managers, employees, internal auditors. External users: lenders (banks), suppliers (payables), customers, the government and ZRA (tax), investors, the public. Accounting information = the statement of profit or loss and the statement of financial position.",
    activity: "Role play: each group is one user (bank manager, ZRA officer, owner, supplier) and says what it wants to know from a shop's statements and why.",
    mistakes: "Listing users without saying what each needs to know; forgetting the government and ZRA.",
    ecz: "Paper 1: identify a user and its interest (a bank checks the ability to repay a loan).",
    context: "A trader applying to ZANACO for a loan; ZRA assessing turnover tax.",
  },
  {
    code: "1.1.3", name: "Accounting Terminologies",
    facts: "Business transaction, assets, liabilities, capital, drawings, revenue/income, expenses, purchases, sales, inventory (stock), accounts receivable (debtors), accounts payable (creditors), discount, returns inwards (sales returns) and returns outwards (purchases returns).",
    activity: "Matching game: cards with terms and definitions; then learners label items from a shop (a fridge, stock of soap, money owed to a supplier) with the right term.",
    mistakes: "Calling goods bought for resale an asset like equipment; mixing receivables and payables; thinking drawings are a business expense.",
    ecz: "Paper 1: one-word definitions (\"exchange of goods, money or services for money's worth\" = transaction); Paper 2: classify items.",
    context: "A grocery in Kalabo market: stock of mealie meal (inventory), a fridge (asset), credit from a wholesaler in Mongu (payable).",
  },
  {
    code: "1.1.4", name: "Accounting Concepts",
    facts: "Business entity (the business is separate from the owner: capital is owed to the owner), going concern, accruals/matching (income and expenses of the same period), consistency, prudence (do not overstate profit or assets; provide for losses), realisation (revenue counted when goods pass to the buyer), historical cost (assets at cost), money measurement, duality (every transaction has two sides), materiality.",
    activity: "Case cards: \"The owner takes K500 from the till for his child's school fees\" — groups name the concept that applies and explain.",
    mistakes: "Confusing prudence with matching; thinking the business entity concept means the owner owns nothing.",
    ecz: "Paper 1 every year: the concept that treats capital as a liability (business entity), records assets at cost (historical cost), compares expenses with revenue for the same period (matching).",
    context: "A salon owner in Lusaka keeping personal and salon money separate.",
  },
  {
    code: "1.2.1", name: "Ethics in Accountancy",
    facts: "Integrity, objectivity, professional competence and due care, confidentiality, professional behaviour (the syllabus lists integrity, honesty, discipline, trustworthiness, accountability). Non-adherence: fraud, money laundering (concealing the source of illegal funds), loss of jobs, imprisonment, loss of licence. Regulator: the Zambia Institute of Chartered Accountants (ZICA), which registers and disciplines accountants under the Accountants Act.",
    activity: "Ethical dilemma cards: a manager asks a clerk to back-date an invoice; groups decide what an ethical accountant does and which principle applies.",
    mistakes: "Naming ZRA or the Bank of Zambia as the regulator of accountants; mixing confidentiality with secrecy from auditors.",
    ecz: "Paper 1 (Q37–38 in 2025): accounting ethics; concealing the source of funds = money laundering.",
    context: "ZICA's register of practising accountants; cases of public funds misuse reported by the Auditor General.",
  },
  {
    code: "1.3.1", name: "Types of Business Transactions",
    facts: "Cash transactions (paid at once, by cash, cheque or mobile money), credit transactions (paid later: creates receivables or payables), barter (goods for goods, no money: a vehicle exchanged for land).",
    activity: "Learners record five transactions from their home or a market stall and classify each as cash, credit or barter.",
    mistakes: "Treating a mobile-money payment as credit; thinking a credit sale is not a sale until paid.",
    ecz: "Paper 1: exchanging a vehicle for land = barter; goods bought for cash for resale go to the cash book, not the purchases journal.",
    context: "A fisherman in Kalabo exchanging fish for maize; a shop selling on credit to teachers until month-end.",
  },
  {
    code: "1.3.2", name: "Accounting Equation",
    facts: "Assets = Capital + Liabilities (Capital = Assets − Liabilities). Every transaction changes at least two items and the equation still balances: buying a computer on credit raises assets and liabilities by the same amount; drawings lower assets and capital.",
    activity: "Running table on the board: | Transaction | Assets | = | Capital | + | Liabilities | — learners add each transaction of a new tuck shop and check that the two sides stay equal.",
    mistakes: "Adding a transaction to one side only; treating a loan as capital; forgetting that profit increases capital.",
    ecz: "Paper 1: find the missing capital or liability; the effect of a transaction on the equation (options as a table: Assets | Liabilities | Capital).",
    context: "Mutinta starts a vegetable stand with K2 000 savings and K1 000 borrowed from a village bank.",
  },
  {
    code: "1.4.1", name: "Classes of Accounts",
    facts: "Personal accounts: people and businesses (receivables, payables, capital, drawings). Real accounts: things owned (premises, motor vehicles, cash, inventory). Nominal accounts: incomes, expenses, gains and losses (rent, wages, sales, purchases, discount).",
    activity: "Card sort into three columns: Personal | Real | Nominal, with 15 account names from a real shop.",
    mistakes: "Putting cash or bank under personal; putting drawings under nominal (ECZ treats drawings and capital as personal accounts).",
    ecz: "Paper 2 Q2(a) most years: classify accounts as real, personal or nominal, or define them with an example; Paper 1: accounts for properties = real, ledger for revenues = nominal.",
    context: "The ledger of a hardware shop in Mongu.",
  },
  {
    code: "1.4.2", name: "Principle of Double Entry",
    facts: "Every transaction is recorded twice: DEBIT the account that receives (an asset increasing, an expense, drawings) and CREDIT the account that gives (capital, a liability increasing, income, the asset that goes down). The Details column names the OTHER account. Balancing off: add both sides, write the bigger total on both sides on the same line, put the difference as Balance c/d on the smaller side, and bring it down as Balance b/d on the opposite side.",
    formats: ["ledger"],
    activity: "\"Giver and receiver\" role play with labelled boxes (Cash, Purchases, Mwila): a learner moves a K-note card from the giving box to the receiving box, the class writes the debit and credit.",
    mistakes: "Debiting the giver; writing the account's own name in its Details column; putting Balance b/d on the same side as Balance c/d; dating the b/d balance at the end of the period.",
    ecz: "Paper 1: the double entry for cash sales paid into the bank (Dr Bank, Cr Sales); Paper 2: a customer's account in the seller's ledger, balanced off.",
    context: "A month's transactions of Chanda's phone-repair shop.",
  },
  {
    code: "1.4.3", name: "Types of Ledgers",
    facts: "Sales (receivables) ledger: credit customers' accounts; Purchases (payables) ledger: credit suppliers' accounts; General (nominal) ledger: all other accounts (assets, expenses, income, capital); Private ledger: capital, drawings and confidential accounts; the cash book is a ledger and a book of prime entry.",
    formats: ["ledger"],
    activity: "Learners sort a box of account cards into four labelled ledger files, then post a credit sale to the right ledger.",
    mistakes: "Putting a credit supplier in the sales ledger; putting rent owing in the purchases ledger.",
    ecz: "Paper 2 Q2(a): name the ledger for each account (office machinery → general; cash at bank → cash book; accounts payable → purchases ledger).",
    context: "A wholesaler in Lusaka's Kamwala area with 40 credit customers.",
  },
  {
    code: "1.5.1", name: "Types of Books of Prime Entry",
    facts: "Sales day book (source: copy/duplicate sales invoice), Purchases day book (original invoice received), Sales returns (returns inwards) day book (copy credit note sent), Purchases returns (returns outwards) day book (original credit note received, or the debit note sent). Day books record CREDIT transactions only, at the net value after trade discount; monthly totals are posted to Sales, Purchases or Returns accounts and each item to the personal account.",
    formats: ["dayBook", "ledger"],
    activity: "Groups act as seller and buyer: the seller writes a sales invoice (with 10% trade discount) and a credit note, the buyer records them in its purchases and returns day books.",
    mistakes: "Recording cash sales in the sales day book; entering the amount before trade discount; mixing original and copy documents.",
    ecz: "Paper 2 Q1(a) EVERY year: match each source document to its book of prime entry (a table to complete); Q1(b) often: write up one day book only (\"prepare the purchases journal only\"); Paper 1: source document for the purchases returns journal.",
    context: "Invoices between Kalabo General Dealers and a Mongu wholesaler.",
  },
  // ── Form 2 ─────────────────────────────────────────────────────────────
  {
    code: "2.1.1", name: "Types of Books of Prime Entry",
    facts: "Cash book: one-column (cash), two-column (cash and bank), three-column (discount, cash, bank); contra entries (C) when cash is banked or withdrawn for office use; discount allowed (Dr) and received (Cr) totals posted to the general ledger. Petty cash book with the imprest system: the float is restored each period by the amount spent; analysis columns (postage, cleaning, travel). The general journal: purchase and sale of non-current assets on credit, opening entries, corrections, bad debts written off, drawings of goods.",
    formats: ["cashBook", "journal"],
    activity: "Run the class tuck shop's three-column cash book for a week from receipts, cheque counterfoils and mobile-money messages; a petty cash voucher exercise with an imprest of K500.",
    mistakes: "Putting discounts in the cash or bank columns; balancing the discount columns; showing an overdraft as a debit balance; forgetting contra entries on both sides; journal entries without narration when one is required.",
    ecz: "Paper 2 Q1(b): a two- or three-column cash book or a bank account for a week (2019, 2025), or journal entries with narrations not required (2022, 2024: computers bought on credit; owner took goods → Dr Drawings Cr Purchases; bad debt written off).",
    context: "A boarding school canteen banking its takings at ZANACO; staff paid by mobile money.",
  },
  {
    code: "2.2.1", name: "Extracting the Trial Balance",
    facts: "A list of ledger balances on a date, debit and credit, to check the arithmetical accuracy of the double entry. Debit: assets, expenses, purchases, returns inwards, drawings, opening inventory, discount allowed. Credit: capital, liabilities, sales, returns outwards, income, discount received, provisions. Closing inventory is NOT in the trial balance (it appears as a note).",
    formats: ["trialBalance"],
    activity: "Each group balances two accounts from a set of ledgers on chart paper; the class builds the trial balance together and finds why it does not agree when one group's balance is wrong.",
    mistakes: "Putting drawings or returns inwards on the credit side; listing closing inventory; a heading without \"as at\"; totals that do not agree.",
    ecz: "Paper 2 Q1(c) EVERY year: prepare a trial balance from a list of balances, or redraft a wrongly prepared one, \"with a correct heading\" (a mark for the heading); Paper 1: redraft a trial balance and give its total.",
    context: "T. Mulenga's general dealer shop with a ZANACO loan and premises.",
  },
  {
    code: "2.3.1", name: "Capital and Revenue Receipts and Expenditure",
    facts: "Capital expenditure: buying or improving a non-current asset and the costs of bringing it into use (delivery, installation, legal fees, registration of a NEW vehicle). Revenue expenditure: day-to-day running costs and repairs (repainting, road tax for an old vehicle, wages, interest). Capital receipts: capital introduced, loans, proceeds from selling a non-current asset. Revenue receipts: sales of goods, rent, commission, interest received.",
    activity: "Two-column sort on the board with 12 school expenses (a new borehole, painting classrooms, buying chalk, installing solar panels).",
    mistakes: "Treating repairs as capital; treating sale of inventory as a capital receipt; forgetting that delivery of a new van is part of its cost.",
    ecz: "Paper 2 Q1(d) EVERY year: classify five items as capital or revenue expenditure or receipts; Paper 1: which item is capital expenditure.",
    context: "A transport business in Mongu buying a new truck and paying for its first registration and its tyres.",
  },
  {
    code: "2.4.1", name: "Statement of Profit or Loss (Income Statement)",
    facts: "Net sales = sales − returns inwards. Cost of sales = opening inventory + net purchases (purchases − returns outwards + carriage inwards) − closing inventory. Gross profit = net sales − cost of sales. Net profit = gross profit + other income − expenses. Carriage outwards is an expense; carriage inwards is part of cost of sales.",
    formats: ["incomeStatement"],
    activity: "Groups prepare the statement of profit or loss of the school tuck shop for the term from its real figures, then compare gross profit between groups.",
    mistakes: "Adding closing inventory; putting carriage inwards with expenses; including drawings or a loan as an expense; headings \"as at\" instead of \"for the year ended\".",
    ecz: "Paper 1: cost of sales and cost of goods sold calculations; Paper 2 Section B: full statements of a sole trader, often with adjustments (2022 GCE).",
    context: "A grocery's year: sales of mealie meal, sugar and cooking oil.",
  },
  {
    code: "2.4.2", name: "Statement of Financial Position (Balance Sheet)",
    facts: "Assets = Capital + Liabilities, set out vertically: non-current assets, current assets in order of liquidity (inventory, receivables, prepayments, bank, cash), current liabilities, non-current liabilities, capital (opening + net profit − drawings). Working capital = current assets − current liabilities; capital employed = capital + non-current liabilities; owner's fund = capital.",
    formats: ["financialPosition"],
    activity: "Learners turn the tuck shop's trial balance and profit into a statement of financial position on chart paper and check that it balances.",
    mistakes: "Putting the bank overdraft under current assets; adding drawings to capital; forgetting to deduct depreciation from cost.",
    ecz: "Paper 2 Section B every year: the statement of financial position after the income statement (sole trader, partnership, club or manufacturer).",
    context: "A small hardware shop with a delivery van and a loan from a microfinance company.",
  },
  {
    code: "2.5.1", name: "Accounting Ratios",
    facts: "Gross profit margin = gross profit ÷ net sales × 100; mark-up = gross profit ÷ cost of sales × 100; net profit margin = net profit ÷ net sales × 100; rate of inventory turnover = cost of sales ÷ average inventory (average = (opening + closing) ÷ 2); return on capital employed = net profit ÷ capital employed × 100; current ratio = current assets : current liabilities; quick (acid test) ratio = (current assets − inventory) : current liabilities. A mark-up of 25% is a margin of 20%.",
    activity: "Compare two Mongu shops' figures (one sells fast-moving groceries, one sells furniture) and explain why their inventory turnover differs.",
    mistakes: "Dividing by cost when margin is asked (and by sales for mark-up); averaging inventory wrongly; giving a ratio without the formula.",
    ecz: "Paper 2 Q3B(ii) almost every year: from sales, inventories, purchases and expenses (or GP and NP as % of sales), calculate cost of sales, gross and net profit, mark-up or margin, rate of inventory turnover, working capital; also \"ways to increase working capital\". Paper 1: gross profit margin.",
    context: "A trader deciding whether to stock more fast-moving goods before Christmas.",
  },
  // ── Form 3 ─────────────────────────────────────────────────────────────
  {
    code: "3.1.1", name: "Introduction to adjustments to Financial Statements",
    facts: "Adjustments make the statements follow the accruals (matching) and prudence concepts: accrued and prepaid expenses and incomes, bad debts, bad debts recovered, allowance for doubtful debts, depreciation, drawings of goods, closing inventory. Each adjustment affects TWO places: the statement of profit or loss and the statement of financial position.",
    activity: "Learners list a school's bills at the end of term (electricity unpaid, rent paid for next term) and decide which belong to this term.",
    mistakes: "Adjusting only the income statement and forgetting the statement of financial position.",
    ecz: "Notes under the trial balance in Section B (\"wages owing K…\", \"insurance prepaid K…\").",
    context: "ZESCO bill for December not yet paid on 31 December.",
  },
  {
    code: "3.1.2", name: "Accruals and Prepayments",
    facts: "Expense for the year = paid + accrued (owing) at the end − accrued at the start − prepaid at the end + prepaid at the start. An accrued expense is a current liability; a prepaid expense a current asset; income received in advance a current liability; income owing (in arrears) a current asset. In a ledger account: accrual c/d on the debit side of an expense account, prepayment c/d on the credit side; rent receivable: arrears b/d on the debit side.",
    formats: ["ledger"],
    activity: "Timeline on the board of rent paid by a school canteen across two years; learners shade the months belonging to each year and calculate the charge.",
    mistakes: "Adding a prepayment to the expense; showing rent received in advance as income; putting accruals with current assets.",
    ecz: "Paper 1: rent received in advance (a current liability); Paper 2 Q2(b): a rent receivable or expense account for the year with the transfer to the income statement (2020 specimen); Section B notes.",
    context: "A shop in Mongu renting its premises from the council at K1 500 a month.",
  },
  {
    code: "3.1.3", name: "Bad Debts",
    facts: "A debt that will not be paid is written off: Dr Bad debts, Cr the customer; at year-end Bad debts is transferred to the statement of profit or loss as an expense and receivables are reduced.",
    formats: ["journal", "ledger"],
    activity: "Story of a customer who moved to Lusaka without paying; learners write the journal entry and post it.",
    mistakes: "Crediting Bad debts; leaving the debt in receivables after writing it off.",
    ecz: "Paper 2: journal entry for writing off a bad debt (2024 GCE); sales ledger control account (bad debts on the credit side).",
    context: "A trader selling on credit to civil servants who are transferred.",
  },
  {
    code: "3.1.4", name: "Bad Debts Recovered",
    facts: "Reinstate the debt (Dr customer, Cr Bad debts recovered), then record the cash (Dr Cash/Bank, Cr customer). Bad debts recovered is income in the statement of profit or loss.",
    formats: ["journal"],
    activity: "Continue the bad-debt story: the customer comes back and pays; learners record both entries.",
    mistakes: "Crediting Sales; skipping the reinstatement entry.",
    ecz: "Paper 1 and Paper 2 journal questions; income in a Section B statement.",
    context: "A customer who returns to Kalabo after a year and settles an old account.",
  },
  {
    code: "3.1.5", name: "Allowance (Provision) for Doubtful Debts",
    facts: "Allowance = % × receivables (after writing off bad debts). Creating or increasing it: Dr statement of profit or loss (only the INCREASE), Cr Allowance for doubtful debts; a decrease is income. In the statement of financial position, receivables are shown less the full allowance.",
    formats: ["ledger"],
    activity: "Three-year table on the board (receivables, allowance at 5%, change) completed by the class before drawing the account.",
    mistakes: "Charging the full allowance every year instead of the change; calculating the % before deducting bad debts; debiting the allowance account when it increases.",
    ecz: "Paper 2 Q2(b) (2017, 2025): the allowance for doubtful debts account over three years at 4–5% of receivables, with the transfers to the income statement and the balance b/d.",
    context: "A wholesaler whose receivables grow every year.",
  },
  {
    code: "3.1.6", name: "Financial Statements with Adjustments",
    facts: "Work each adjustment out first as a working, then put both effects in the statements: expense ± accruals/prepayments, depreciation charge, bad debts and the change in allowance in the income statement; accruals, prepayments, accumulated depreciation and net receivables in the statement of financial position.",
    formats: ["incomeStatement", "financialPosition"],
    activity: "Pairs work one adjustment each on a shared trial balance, then the class assembles the final statements.",
    mistakes: "Using the trial balance figure without the adjustment; missing the second effect of an adjustment.",
    ecz: "Paper 2 Section B: a sole trader's statements with 4–6 notes (2022 GCE T Lukama and Son).",
    context: "A general dealer's year-end in Mansa.",
  },
  {
    code: "3.2.1", name: "Revised Cash book",
    facts: "Bring the cash book up to date with items on the bank statement not yet recorded: debit side credit transfers, direct credits, dividends and interest received; credit side bank charges, standing orders, direct debits, dishonoured cheques. Then balance it.",
    formats: ["cashBook", "bankReconciliation"],
    activity: "Learners compare a real-looking bank statement with the cash book, ticking matching items in two colours.",
    mistakes: "Putting unpresented cheques in the revised cash book; entering bank charges on the debit side.",
    ecz: "Paper 2 Q3A(iii) (2020 specimen, 2022, 2024): update the cash book, then the bank reconciliation statement; overdrafts are common.",
    context: "A shop's account with Zambia National Commercial Bank: SMS alerts, ATM charges.",
  },
  {
    code: "3.2.2", name: "Bank Reconciliation Statement",
    facts: "Starting from the revised cash book balance: add unpresented cheques, deduct uncredited deposits (lodgements) = bank statement balance; reverse the signs when starting from the bank statement or with an overdraft. The statement is not part of the double entry.",
    formats: ["bankReconciliation"],
    activity: "Same documents as the revised cash book: groups reconcile and check that they reach the bank statement balance.",
    mistakes: "Adding uncredited deposits; mixing up favourable and overdrawn balances; leaving out the title.",
    ecz: "Paper 2 Q3A: the statement after the revised cash book; Paper 1: a cheque the bank refuses to pay (dishonoured), the source for the revised cash book (bank statement).",
    context: "Reconciling a school's account at the end of the month.",
  },
  {
    code: "3.3.1", name: "Errors not revealed by the Trial Balance",
    facts: "Omission (not recorded at all), commission (right amount, wrong personal account of the same class), principle (wrong class of account: an asset bought posted to Purchases), original entry (wrong amount in the book of prime entry, both sides), complete reversal (correct accounts, sides reversed), compensating (two errors cancel). Each is corrected by a journal entry without the suspense account.",
    formats: ["journal"],
    activity: "Error detectives: groups receive a set of ledgers with planted errors, name each error and write the correcting journal entry.",
    mistakes: "Using the suspense account for these errors; confusing commission with principle.",
    ecz: "Paper 1: entry in the wrong personal account of the same class = commission; Paper 2 Q3A(i): explain an error with an example (complete reversal, 2024).",
    context: "A clerk posting a payment from B. Phiri to B. Phiri & Sons.",
  },
  {
    code: "3.3.2", name: "Errors revealed by the Trial Balance",
    facts: "Single entry (one side only), entry on the same side twice, different amounts on each side, under- or over-casting (adding up wrongly), a balance left out of the trial balance. Correct by journal entry with the Suspense account as the other side.",
    formats: ["journal"],
    activity: "Groups total a planted wrong day book and find which account is out by how much.",
    mistakes: "Correcting the full amount when only the difference is wrong; correcting the wrong side.",
    ecz: "Paper 1: an error revealed by the trial balance; Paper 2 Q3A(ii): journal corrections (narrations not required).",
    context: "The canteen's purchases day book under-cast by K200.",
  },
  {
    code: "3.3.3", name: "Suspense Account",
    facts: "The trial balance difference is put in a suspense account so the trial balance agrees; each correcting journal entry that involves suspense is posted to it, and it closes with no balance. The opening balance is the difference on the short side (credit side short → credit balance).",
    formats: ["journal", "suspense"],
    activity: "Learners correct four errors and watch the suspense account close to nil.",
    mistakes: "Opening the suspense account on the wrong side; posting errors of principle or commission to it.",
    ecz: "Paper 2 Q3A(ii) most years: journal entries and the suspense account, \"determining the opening balance\" (EMK Stationery 2022, Ruth Maluma 2024: credit side short by K32 860); Paper 1: when a suspense account is opened.",
    context: "A trial balance that fails to agree at a hardware shop.",
  },
  {
    code: "3.4.1", name: "Types of Control Accounts",
    facts: "Sales ledger (receivables) and purchases ledger (payables) control accounts summarise the personal ledgers from book-of-prime-entry TOTALS; they locate errors, help prevent fraud and give quick totals. Include only items that affect debtors or creditors: exclude cash sales, cash purchases, the allowance for doubtful debts and trade discount. A contra (set-off) is credited in the sales control and debited in the purchases control.",
    formats: ["controlAccount"],
    activity: "Groups list a month's totals from day books and the cash book of a wholesaler, cross out the items that do not belong, then draw the control account.",
    mistakes: "Including cash sales; putting discount allowed on the debit side; forgetting dishonoured cheques (debit of the sales control).",
    ecz: "Paper 2 Q3 (2017, 2019, 2020, 2022 PLCA, 2024, 2025 PLCA): prepare the sales or purchases ledger control account only, showing the balance c/d; Paper 1: contra entries and the sources of entries.",
    context: "Lusaka Wholesalers with 60 credit customers.",
  },
  {
    code: "3.5.1", name: "Depreciation of Non-Current Assets",
    facts: "Depreciation: the part of the cost of a non-current asset used up in a period. Causes: wear and tear, passage of time (leases, patents), obsolescence (computers), depletion (mines, quarries). It is an expense (matching) and reduces the asset's net book value; it is not money set aside.",
    activity: "Learners compare a new and a five-year-old school computer or bicycle and list why its value fell.",
    mistakes: "Thinking depreciation is cash saved to replace the asset; giving \"the market falls\" as a cause.",
    ecz: "Paper 2 Q2(c): define depreciation and give a cause, or the most likely cause for each asset (patents and leases → passage of time).",
    context: "A minibus on the Mongu–Lusaka road; mining equipment on the Copperbelt.",
  },
  {
    code: "3.5.2", name: "Calculating Depreciation",
    facts: "Straight line (fixed instalment) = (cost − residual value) ÷ useful life, or % × cost: the same each year. Reducing balance = % × net book value at the start of the year: more in early years (motor vehicles, machinery). Revaluation: loose tools, livestock, crockery. Unless told otherwise: a full year's depreciation in the year of purchase and none in the year of sale. Disposal: profit or loss = proceeds − net book value of the asset sold.",
    formats: ["depreciation"],
    activity: "Two groups depreciate the same K60 000 van over three years, one by straight line and one by reducing balance at 20%, and graph the net book values.",
    mistakes: "Applying reducing balance to cost every year; deducting depreciation in the asset account; depreciating in the year of sale against the instruction.",
    ecz: "Paper 2 Q2(d) EVERY year: two machines or vans bought on a date, one sold later: the asset account, provision for depreciation and disposal accounts (2017, 2019, 2022, 2024, 2025 M. Banda); Q2(c): the best method for each asset; Paper 1: straight-line charge.",
    context: "A farmer in Choma buying two tractors from a Lusaka dealer.",
  },
  // ── Form 4 ─────────────────────────────────────────────────────────────
  {
    code: "4.1.1", name: "Non-Profit Making Organisations",
    facts: "Clubs, churches, societies: run for members, not profit. Income: subscriptions, donations, entrance fees, fund-raising, bar or refreshments profit. Profit = surplus, loss = deficit, capital = accumulated fund.",
    activity: "Learners interview the treasurer of the school's football club or a church committee about where their money comes from.",
    mistakes: "Calling the surplus a profit or the accumulated fund capital.",
    ecz: "Paper 1: the equivalent of capital in a club (accumulated fund), the surplus of income over expenditure.",
    context: "Kaluwe Stars Football Club, Lusco Tennis Club, a church choir.",
  },
  {
    code: "4.1.2", name: "Receipts and Payments Account",
    facts: "A summary of all cash and bank receipts and payments of the year, capital and revenue alike, with opening and closing balances; it does not show the surplus.",
    formats: ["club"],
    activity: "Learners summarise a term of the school club's receipt book and payment vouchers into a receipts and payments account.",
    mistakes: "Adjusting for accruals in it; leaving out the purchase of equipment.",
    ecz: "Paper 2 Section B club question (2022 GCE Lusco Tennis Club): prepare the receipts and payments account.",
    context: "A village savings group's treasurer's book.",
  },
  {
    code: "4.1.3", name: "Income and Expenditure Account",
    facts: "Like a statement of profit or loss for a club: revenue income and expenses of the year only (adjusted for accruals and prepayments, depreciation), bar or refreshments profit from its own trading account, and subscriptions from the subscriptions account. It ends in a surplus or deficit.",
    formats: ["club"],
    activity: "Groups each prepare one part (subscriptions account, refreshments trading account, income and expenditure) of the same club and join them.",
    mistakes: "Using subscriptions received instead of subscriptions for the year; including the purchase of equipment.",
    ecz: "Paper 2 Section B every year it is set (2017 Matero Social Club, 2020 Moonze Football Club, 2022, 2025 Kaluwe Stars): accumulated fund, subscriptions account, refreshments trading account, income and expenditure.",
    context: "A football club selling drinks at matches.",
  },
  {
    code: "4.1.4", name: "Statement of Financial Position",
    facts: "Accumulated fund at the start (from a statement of affairs) + surplus (or − deficit) = accumulated fund at the end; subscriptions in arrears are a current asset, subscriptions in advance a current liability.",
    formats: ["club", "financialPosition"],
    activity: "Learners finish the club's statements from the earlier lessons.",
    mistakes: "Forgetting the subscriptions in advance; adding donations for a capital project to income instead of a fund.",
    ecz: "Paper 2 Section B: \"calculate the accumulated fund at 1 January\" and the closing statement of financial position.",
    context: "A tennis club's clubhouse and equipment.",
  },
  {
    code: "4.2.1", name: "Formation of Partnership",
    facts: "Two to twenty people in business together, with a partnership deed (agreement) on capital, profit-sharing ratio, interest on capital and drawings, salaries. Where there is no agreement the Partnership Act 1890 applies: profits and losses shared equally, no interest on capital, no salaries, no interest on drawings, 5% interest a year on partners' loans.",
    activity: "Groups write a short partnership deed for a two-person business they could start (a car wash), then compare with what the Act says.",
    mistakes: "Saying the Act gives interest on capital; forgetting the 5% on loans.",
    ecz: "Paper 1: an item NOT in a partnership agreement; goodwill.",
    context: "Two friends opening a barbershop in Mongu.",
  },
  {
    code: "4.2.2", name: "Statement of Profit or Loss and Appropriation",
    facts: "Net profit + interest on drawings − interest on capital − salaries = residual profit, shared in the profit-sharing ratio. Interest on a partner's loan is an expense in the statement of profit or loss, not an appropriation.",
    formats: ["appropriation"],
    activity: "Share K90 000 profit between two partners in 3:2 after interest on capital at 10% and a salary for one; check that the shares add back to the profit.",
    mistakes: "Sharing profit before interest and salaries; adding interest on drawings to a partner; treating the loan interest as an appropriation.",
    ecz: "Paper 2 Section B (2017 Lukundo & Isaac, 2025 Tamara and Bina): statement of profit or loss and appropriation with depreciation and other adjustments.",
    context: "A partnership running a grocery and a hammer mill.",
  },
  {
    code: "4.2.3", name: "Statement of Financial Position",
    facts: "Capital accounts (fixed) and current accounts (each partner's interest, salary, share of profit, less drawings) side by side; a debit balance on a current account is deducted. Assets and liabilities as for a sole trader.",
    formats: ["appropriation", "financialPosition"],
    activity: "Learners draw the two current accounts in columnar form and carry the balances into the statement of financial position.",
    mistakes: "Adding drawings to the current account; putting a current account's debit balance as positive.",
    ecz: "Paper 2 Section B: \"draw up the current accounts of both partners\" and the partnership statement of financial position.",
    context: "The same partnership's year-end.",
  },
  {
    code: "4.3.1", name: "Introduction to Incomplete Records and Single Entry",
    facts: "Single entry: only cash and personal records kept. Net worth method: statements of affairs at the start and the end; profit = closing capital − opening capital + drawings − new capital. Conversion method: credit sales = closing receivables + receipts from customers − opening receivables (and similarly purchases from payables), total sales = credit + cash sales, then the full statements.",
    formats: ["incompleteRecords"],
    activity: "Learners reconstruct a market trader's year from her notebook of money received and paid and what customers owe her.",
    mistakes: "Using cash received from customers as sales; forgetting drawings of goods; adding new capital to profit.",
    ecz: "Paper 2 Section B (2020 Matyola Chilumuna, 2024 D. Makwaza): statement of affairs for opening capital, sales and purchases from totals, statements; Paper 1: opening capital under single entry, use of creditors' figures.",
    context: "A trader at Mongu's Lyambai market who keeps only a notebook.",
  },
  {
    code: "4.4.1", name: "Manufacturing Costs",
    facts: "Direct costs (prime cost): direct materials, direct labour (machine operators), direct expenses (royalties). Indirect costs (factory overheads): indirect labour (supervisors), factory rent, power, depreciation of machinery. Office and selling costs go to the statement of profit or loss.",
    formats: ["manufacturing"],
    activity: "Visit or video of a local maker (a carpentry workshop, a bakery): learners list its costs and sort them into direct, factory overhead and office or selling.",
    mistakes: "Putting the supervisor's wages in prime cost; putting office rent in the manufacturing account.",
    ecz: "Paper 1: direct materials + direct wages + direct expenses = prime cost.",
    context: "A furniture workshop in Kalabo; Zambeef's processing plant.",
  },
  {
    code: "4.4.2", name: "Types of Inventory/Stocks",
    facts: "Raw materials, work in progress (partly finished goods), finished goods; each has opening and closing inventories that appear in different places: raw materials and work in progress in the manufacturing account, finished goods in the statement of profit or loss; all three closing inventories are current assets.",
    formats: ["manufacturing"],
    activity: "Classify items in a bakery (flour, dough in the oven, bread on the shelf).",
    mistakes: "Putting finished goods inventory in the manufacturing account.",
    ecz: "Section B manufacturing question: closing inventories of all three in the statement of financial position.",
    context: "A bakery in Mongu.",
  },
  {
    code: "4.4.3", name: "Manufacturing Account",
    facts: "Cost of raw materials consumed + direct labour + direct expenses = prime cost; + factory overheads; + opening − closing work in progress = cost of production (no manufacturing profit at O Level).",
    formats: ["manufacturing"],
    activity: "Groups build the manufacturing account of a toy maker step by step from labelled cost cards.",
    mistakes: "Adjusting for work in progress before prime cost; leaving out the depreciation of machinery.",
    ecz: "Paper 2 Section B (2019 J. Katwishi toy manufacturer, 2024 S. Panga Manufacturing): manufacturing account with accruals, then the trading, profit and loss account and the balance sheet; Paper 1: cost of production.",
    context: "A metal-fabrication workshop making window frames.",
  },
  {
    code: "4.4.4", name: "Financial Statements",
    facts: "Statement of profit or loss of a manufacturer: cost of sales = opening finished goods + cost of production − closing finished goods; then gross profit and expenses (office, selling and distribution). Statement of financial position with the three inventories.",
    formats: ["manufacturing", "incomeStatement", "financialPosition"],
    activity: "Finish the toy maker's statements from the manufacturing account.",
    mistakes: "Using purchases of raw materials in cost of sales; double-counting factory overheads in expenses.",
    ecz: "Paper 2 Section B: all three statements in one question (about 34 marks).",
    context: "A soap manufacturer in Ndola.",
  },
  {
    code: "4.5.1", name: "Manual Systems",
    facts: "Data processing terms: data, information, batch and real-time processing, bar-coding, electronic point of sale (EPOS), management information system. Manual accounting: written books; cheap and simple but slow, error-prone and hard to search.",
    activity: "Time a manual posting of 20 transactions against the same done on a spreadsheet.",
    mistakes: "Treating data and information as the same thing.",
    ecz: "Paper 1 and Paper 2 short items: advantages and disadvantages of manual systems.",
    context: "A shop with receipt books versus a supermarket till.",
  },
  {
    code: "4.5.2", name: "Electronic Systems",
    facts: "Accounting software (Sage, QuickBooks, Pastel, spreadsheets): fast, accurate, automatic totals and reports, inventory control, payroll, cash management; but costly, needs power and skills, and risks viruses, hacking and data loss (back-ups needed).",
    activity: "Set up a simple cash book in a spreadsheet with SUM formulas and a running balance.",
    mistakes: "Saying computers prevent all errors (wrong input still gives wrong output).",
    ecz: "Paper 1 and short Paper 2 items comparing manual and electronic systems.",
    context: "ZRA's TaxOnline and Smart Invoice; a supermarket's barcode scanner.",
  },
];

/** How ECZ sets the two Principles of Accounts papers. */
export const ACCOUNTS_PAPERS = `HOW ECZ SETS PRINCIPLES OF ACCOUNTS, from the 21 papers of 2016–2025:
- Paper 1: 40 multiple-choice questions (A–D), 1 mark each, in syllabus order: careers and users (Q1), concepts (Q2), transactions and source documents (Q3–6), double entry and classes of accounts (Q7–10), the trial balance (Q11–12, one asks for the total of a redrafted trial balance), statement of profit or loss items (Q13–15), accruals and prepayments, drawings, depreciation (Q16–18), errors and the suspense account (Q19–21), bank reconciliation (Q22–23), control accounts (Q24–25), club accounts (Q26–27), capital and revenue items, incomplete records (Q28–31), partnership and goodwill (Q32–33), manufacturing costs (Q34–36), ethics (Q37–38), ratios and cost of goods sold (Q39–40). About a quarter are calculations; options are amounts (K57 500.00) or double entries ("Debit Bank account, Credit Sales account").
- Paper 2: 100 marks. Section A (66 marks), all compulsory:
  - Question 1 [22]: (a) source documents and books of prime entry (complete or match a table) [4]; (b) write up ONE book of prime entry, a two- or three-column cash book or bank account for a week, or journal entries ("narrations are not required") [6–8]; (c) prepare or redraft a trial balance from a list of balances "with a correct heading" [6–8]; (d) classify five items as capital or revenue expenditure or receipts [5].
  - Question 2 [22]: (a) classify accounts as real, personal or nominal, or name the ledger for each [3–4]; (b) a customer's or supplier's account in a named trader's ledger, a rent account, or the allowance for doubtful debts over three years [6]; (c) depreciation: a cause or the best method for each asset, or advantages of straight line [3]; (d) two machines or vans bought on a date, one sold later: asset account, provision for depreciation and disposal accounts, "a full year's depreciation in the year of purchase and none in the year of sale" [8–9].
  - Question 3 [22], EITHER A: kinds of error and their effect on the trial balance, journal corrections and the suspense account (find its opening balance), then a revised cash book and bank reconciliation statement; OR B: a sales or purchases ledger control account ("include only items that affect debtors") and ratio calculations (cost of sales, gross and net profit, mark-up or margin, rate of inventory turnover, working capital).
- Section B (34 marks): Question 4, EITHER/OR, two of: a partnership (statement of profit or loss and appropriation, current accounts, statement of financial position); a club (accumulated fund, receipts and payments, subscriptions account, refreshments trading account, income and expenditure, statement of financial position); incomplete records (statement of affairs, missing sales and purchases, statements); a manufacturer (manufacturing account, statement of profit or loss, statement of financial position); a sole trader with adjustments.
- How the data is given: a trader with a Zambian name (T. Mulenga, D. Makwaza, Kaluwe Stars Football Club), a list of balances or a trial balance on a date, then numbered notes (adjustments) under it: closing inventory, accruals and prepayments, depreciation rates, bad debts, allowance %. Amounts in kwacha with a space between thousands (K12 000.00). Older papers use Trading, Profit and Loss Account and Balance Sheet; recent ones say Income Statement or Statement of Profit or Loss and Statement of Financial Position.
- How it is marked: a mark for each correct entry (the account name AND the amount on the correct side), a mark for the correct heading, marks for the balance c/d and b/d, and "own figure" (OF) marks that follow through from a learner's earlier error; a figure without a correct label earns nothing.`;

const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN AN ACCOUNTS LESSON (follow these inside the lesson plan layout):
- Introduction: a hook from a real Zambian business (a market trader, the school tuck shop, a hammer mill) with a question that needs the lesson ("How does Mutinta know whether she made a profit?").
- Lesson Development: the rule of the sub-topic (the FACTS: what is debited and credited, or the formula), then ONE worked example in the exact format from ACCOUNTS FORMATS below, set out in a Markdown table with real figures, and the steps learners follow to produce it.
- At least one Activity row has learners work with documents or data (invoices, receipts, a bank statement, a list of balances) and produce the format themselves in groups or pairs, using the entry's ACTIVITY.
- Teaching and Learning Materials: specimen source documents, ruled ledger or cash-book paper (or exercise books ruled by learners), a calculator, chart paper.
- Assessment Criteria: observable, e.g. "Learners correctly balance off the account and bring down the balance on the opposite side".
- Exercise: an ECZ-style task on a short set of transactions for a named Zambian trader, with marks; in the teacher's role, name the common mistake to watch for (from the entry's MISTAKES).`,
  homework: `ACCOUNTS HOMEWORK (the ## Homework section of the lesson plan):
- A short ECZ Paper 2 style task: 4 to 6 dated transactions (or a short list of balances) for a named Zambian trader, and one clear instruction ("Write up the cash book and balance it on 31 March", "Prepare the trial balance with a correct heading") worth about 10 marks, plus one short theory part [2].
- The figures must work out exactly: choose them so the accounts balance and the trial balance agrees.
- End with "**Answers (for the teacher):**" giving the completed format as a Markdown table (as in ACCOUNTS FORMATS) with the totals and the balances, and the mark for each part.`,
  schemeOfWork: `ACCOUNTS SCHEME OF WORK:
- In Learning Activities, name the practical format learners produce each week ("Writing up the three-column cash book from source documents", "Preparing the trial balance of the tuck shop").
- In Teaching and Learning Materials, name the source documents and ruled paper needed.
- Give more weeks to what ECZ tests most (see each entry's ECZ line): books of prime entry and the cash book, the trial balance, capital and revenue items, depreciation with the disposal account, control accounts, errors and the suspense account, bank reconciliation, and the Section B statements (sole trader with adjustments, partnership, club, incomplete records, manufacturing).`,
  assessment: `ACCOUNTS TESTS:
- Follow HOW ECZ SETS PRINCIPLES OF ACCOUNTS above: Paper 1 style multiple-choice items (some calculations, options as amounts or as double entries), and Paper 2 style questions built on a named trader's transactions or balances.
- Give all the data the task needs in the question, as a dated list or a Markdown table (| Details | K |) with the adjustments as numbered notes underneath. Choose the figures so the answer works out EXACTLY: the trial balance must agree, every account must balance, the statement of financial position must balance. Work the whole answer out before writing the question.
- Ask for formats the ECZ way: "Prepare … with a correct heading", "Show the journal entries (narrations are not required)", "Balance the account and bring down the balance on 1 June", "Show your workings".
- The marks for a format question are about one per correct entry plus one for the heading and one for the balance; a 22-mark question is split (a)–(d) like Paper 2 Question 1 or 2.
- In the marking key, every format the learner prepares is written out IN FULL as a Markdown table in the layout of ACCOUNTS FORMATS, with each entry's mark (✓ or (1)) in the Details cell, the totals equal, and the workings (W1, W2 …) under it. Multiple-choice distractors are the common MISTAKES of the entries (the wrong side, before trade discount, the full allowance instead of the change).`,
  learnerNotes: `ACCOUNTS LEARNER NOTES:
- For every format: what it is for, the rule (what goes on the debit and credit side, or the formula), then a fully worked example as a Markdown table in the layout of ACCOUNTS FORMATS with real Zambian figures, then the steps to produce it.
- For every calculation: the formula in words, then a worked example line by line with K amounts.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box saying how ECZ asks about it (from the entry's ECZ line), without naming years.`,
  recordOfWork: "",
};

/** The layouts the entries use, once each, in the order of FORMATS. */
function formatsBlock(entries: AccountsEntry[], feature: string): string {
  if (!entries.length || feature === "schemeOfWork" || feature === "recordOfWork") return "";
  const wanted = new Set(entries.flatMap((e) => e.formats ?? []));
  const list = (Object.keys(FORMATS) as Format[]).filter((f) => wanted.has(f)).map((f) => FORMATS[f]);
  if (!list.length) return "";
  return `ACCOUNTS FORMATS (lay every account, book and statement out exactly like this, as a Markdown table: money columns headed K, a space between thousands, totals in bold on the same row, deductions in brackets):\n\n${list.join("\n\n")}`;
}

export const isAccounts = (subject?: string) => /account|\bpoa\b|book[- ]?keeping/i.test(subject ?? "");

export const ACCOUNTS_GUIDE = makeGuide<AccountsEntry>({
  label: "PRINCIPLES OF ACCOUNTS",
  forWhat: "O Level Principles of Accounts",
  entries: ACCOUNTS_ENTRIES,
  is: isAccounts,
  papers: ACCOUNTS_PAPERS,
  rules: RULES,
  extra: formatsBlock,
  full: (e) =>
    [`### ${e.code} ${e.name}`, `FACTS: ${e.facts}`, `ACTIVITY: ${e.activity}`, `MISTAKES: ${e.mistakes}`, `ECZ: ${e.ecz}`, `CONTEXT: ${e.context}`].join("\n"),
  brief: (e) => `- ${e.code} ${e.name}: ACTIVITY: ${e.activity} ECZ: ${e.ecz}`,
  remedial: (e) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA different way to teach it: ${e.activity}\nKey facts: ${e.facts}`,
});

export const accountsGuideBlock = ACCOUNTS_GUIDE.block;
export const accountsMistakesFor = ACCOUNTS_GUIDE.mistakesFor;
