/**
 * Commerce teaching guide: what the generator needs to know about each
 * sub-topic of the O Level Commerce syllabus (CDC 2024, Forms 1–4) to write a
 * good lesson plan, scheme of work, homework, remedial work, learner notes or
 * test, and how ECZ examines it.
 *
 * Built in November 2026 from:
 *   - the syllabus (19 topics, 53 sub-topics, 64 competences; it shares one
 *     book with Principles of Accounts, and SyllabusParser reads the part
 *     labelled "Commerce", pages 1–38);
 *   - the 12 ECZ Commerce papers in Desktop\paspapers (2016–2024): the
 *     current one-paper format (2020 specimen, 2023, 2024) and the older
 *     ten-question papers.
 *   See ACCOUNTS_COMMERCE_STUDY.md in the project folder for the findings.
 *
 * How it is used: buildUserMessage (prompts.ts) adds a "COMMERCE GUIDE" block
 * to every Commerce prompt; remedialWork.ts adds the sub-topic's common
 * mistakes to a remedial plan. The shared code is in guideKit.ts.
 *
 * To improve it: edit the wording below and restart the AI server.
 */
import { makeGuide, type GuideEntry } from "./guideKit.js";

export interface CommerceEntry extends GuideEntry {
  /** What learners must know: definitions, lists, the Zambian institutions involved. */
  facts: string;
  /** A calculation ECZ sets on it, when there is one. */
  calc?: string;
  /** A CBC activity: role play, a visit, a guest, a project, real documents. */
  activity: string;
  /** Mistakes learners commonly make (for remedial work and "watch out" notes). */
  mistakes: string;
  /** How ECZ examines it, from the 2016–2024 papers. */
  ecz: string;
  /** A real-life Zambian context for hooks and questions. */
  context: string;
}

export const COMMERCE_ENTRIES: CommerceEntry[] = [
  // ── Form 1 ─────────────────────────────────────────────────────────────
  {
    code: "1.1.1", name: "Introduction to Commerce",
    facts: "Commerce = trade (home and foreign: retail, wholesale, imports, exports) + aids to trade (transport, warehousing, banking, insurance, communication, advertising), the activities that remove the hindrances of place, time, risk, finance and knowledge. Importance to the individual (choice, jobs, living standards), the nation (tax, foreign exchange, jobs) and the world (specialisation, interdependence). Careers: entrepreneur, marketer, banker, insurance officer, customs and clearing agent, stockbroker, accountant, economist.",
    activity: "Trace a bag of Mongu rice or a bottle of cooking oil from the farm to the learner's home and name each aid to trade it needed.",
    mistakes: "Treating commerce as only buying and selling; listing aids to trade without saying the hindrance each removes.",
    ecz: "Section A Q1 most years (\"Commerce is … trade and aids to trade\"); Section C essay: explain four aids to trade a farmer or a trader can use [20] (2020 specimen, 2024: a trader of wines and spirits).",
    context: "A farmer in Chisamba selling vegetables in Lusaka; Kalabo traders buying goods from Mongu.",
  },
  {
    code: "1.2.1", name: "Stages of Production",
    facts: "Production: making goods and services that satisfy human wants (creating utility). Needs (food, shelter, clothing) and wants. Direct production (for one's own use: subsistence) and indirect production (for exchange). Primary (extractive: mining, farming, fishing, forestry), secondary (manufacturing and construction), tertiary (commercial services and direct services: teachers, doctors). The stages are linked: copper ore → copper rods → sold through traders.",
    activity: "Groups take one product (copper, maize, timber) and draw its chain through the three stages, with the jobs at each stage.",
    mistakes: "Putting a miner in secondary production; forgetting that services are production; mixing direct production and direct services.",
    ecz: "Older papers Q1 every year: branches of production with examples; essay \"Production is the creation of utility… outline the stages of production\" (2023); Section A: direct vs indirect production.",
    context: "Copper mining on the Copperbelt, Zambia Sugar at Nakambala, Kafue fisheries.",
  },
  {
    code: "1.2.2", name: "Specialisation",
    facts: "Specialisation: concentrating on what one does best (by person, process, firm, region, nation). Division of labour splits a job into tasks. Drivers: division of labour, government policies, technology, natural resources. Benefits: more output, skill, quality, use of machines; challenges: boredom, interdependence, unemployment when demand falls. Specialisation creates surpluses, so it makes trade necessary.",
    activity: "Paper-plane factory: one group makes planes alone, another splits the job into folding, cutting and decorating; compare output in five minutes.",
    mistakes: "Using specialisation and division of labour as the same thing; not linking specialisation to trade.",
    ecz: "Section B short questions and Section A items; older papers part of Q1.",
    context: "Southern Province cattle, Luapula fish, Copperbelt copper; a tailor who only sews collars.",
  },
  {
    code: "1.2.3", name: "Factors of Production",
    facts: "Land (natural resources: reward rent), labour (human effort: wages), capital (man-made aids: interest), enterprise (the entrepreneur who organises the others and bears the risk: profit), technology (information technology, automation, machinery). Technological factors raise output and quality but can replace workers.",
    activity: "Learners list every factor used by a local business (a carpentry shop, a hammer mill) and its reward.",
    mistakes: "Calling money in a bank the factor \"capital\" without saying it buys capital goods; mixing enterprise and labour.",
    ecz: "Older papers Q1: explain enterprise as a factor of production [3]; Section A: rewards of the factors.",
    context: "A hammer mill in Kalabo: land, an operator, the mill, the owner.",
  },
  {
    code: "1.2.4", name: "Production and the environment",
    facts: "Effects: air, water and land pollution, littering, deforestation (charcoal burning), loss of soil and wildlife, climate change. Solutions: waste management (reduce, reuse, recycle), tree planting, public awareness, community involvement, laws enforced by ZEMA (Zambia Environmental Management Agency).",
    activity: "School clean-up and a waste audit: groups weigh and sort the waste in one area and design a 3 Rs poster.",
    mistakes: "Naming effects without the production activity that causes them; vague solutions (\"stop pollution\").",
    ecz: "Section A (2024: deforestation as an effect of production); Section B (2024 Q1: describe three effects of air pollution [3]).",
    context: "Charcoal burning in Western Province; sulphur dioxide from smelters on the Copperbelt.",
  },
  {
    code: "1.3.1", name: "Retail Trade",
    facts: "The retailer is the last link to the consumer: breaks bulk, stocks a variety, gives advice, credit and after-sales service, delivers, informs the wholesaler of demand. Large-scale retailers: supermarkets (Shoprite, Pick n Pay), chain stores (multiples), department stores, hypermarkets, mail order and online shops, franchises. Small-scale: kiosks (tuntembas), market stalls, hawkers, mobile shops. Before opening: location, capital, trading hours, competition, licence from the council.",
    activity: "Run a class or school tuck shop for a week: pricing, display, record of sales; or visit Kalabo market and a supermarket and compare.",
    mistakes: "Listing wholesaler functions as retailer functions; saying retailers always deliver.",
    ecz: "Section A every year (2024: \"transport to the customer\" is NOT a usual retailer function); older papers: features of mail order, advantages of hypermarkets [4].",
    context: "Shoprite in Mongu, the Kalabo main market, Melisa supermarket, a tuntemba selling talk time.",
  },
  {
    code: "1.3.2", name: "Wholesale Trade",
    facts: "The wholesaler buys in bulk from producers and sells in smaller quantities to retailers: breaks bulk, warehouses, gives credit, finances producers, grades and packs, advises. Types: cash and carry (cash only, customers collect, self-service, low prices), delivery wholesalers, specialist wholesalers. Elimination of the wholesaler: big retailers buy direct, producers open their own shops.",
    activity: "Role play the chain producer → wholesaler → retailer → consumer with a bag of sweets and prices at each step; discuss who adds what service.",
    mistakes: "Saying the wholesaler always raises prices with no service; calling cash and carry a retailer.",
    ecz: "Section C essay 2024: describe the features of cash and carry wholesale [10]; Section B short items on wholesaler functions.",
    context: "Wholesalers in Lusaka's Kamwala and Mongu's main road supplying village shops.",
  },
  {
    code: "1.3.3", name: "Documents used in Home Trade",
    facts: "Order of documents: letter of enquiry → quotation / price list / catalogue → order → advice note → delivery note → invoice (with trade discount and terms) → debit note (undercharge) or credit note (overcharge, returns) → statement of account → receipt. Trade discount: off the list price for traders buying in bulk, shown on the invoice. Cash discount: for paying promptly within the terms (\"2.5% 21 days\"). Pro-forma invoice: sent before payment or for a quotation. E&OE: errors and omissions excepted.",
    calc: "An invoice: quantity × unit price = gross; less trade discount %; = net; cash discount % on the net when paid within the terms; less returns (credit note).",
    activity: "Groups trade with each other using printed blank enquiries, quotations, orders, invoices and credit notes; each group checks the other's invoice arithmetic.",
    mistakes: "Taking cash discount before trade discount; confusing debit and credit notes; trade discount shown as a payment term.",
    ecz: "Section B every year: a short invoice to complete (2024: 100 test tubes @ K10.00 less 10% trade discount [3]); older papers Q2(c): an invoice with trade discount, returns and cash discount terms [10].",
    context: "XYZ General Dealers invoicing a school for laboratory items; Paul Mukupa buying box files.",
  },
  {
    code: "1.4.1", name: "Business Contracts",
    facts: "A contract: an agreement the law enforces. Parties: offeror, offeree (witness). Elements: offer and acceptance, consideration, intention to create legal relations, capacity, legality, consent (free agreement). An offer vs an invitation to treat (goods displayed with prices, adverts). Discharge: performance, agreement, frustration (death, insanity, bankruptcy), breach; vitiating factors: misrepresentation, duress, mistake.",
    activity: "Write and sign a simple contract between two groups (to supply 20 school badges), then role-play what happens when one side breaches it.",
    mistakes: "Treating a price tag as an offer; listing \"signature\" as an element.",
    ecz: "Section A (2024: consideration); Section B 2024 Q2(a): three elements of a valid contract [3]; older papers: importance of contracts, define consent, why breach is bad.",
    context: "A contractor agreeing to build a classroom block for a school.",
  },
  {
    code: "1.5.1", name: "Entrepreneur",
    facts: "Entrepreneurship: starting and running a business, taking risks for profit. Personal Entrepreneurial Characteristics (PECs): opportunity seeking, persistence, risk taking, goal setting, information seeking, demand for quality, commitment, creativity, networking, self-confidence. Strengthened by training, mentors, motivational talks, reading.",
    activity: "PECs self-assessment and an interview with a local entrepreneur (a salon owner, a phone repairer) about the PECs that helped them.",
    mistakes: "Saying an entrepreneur avoids risk; listing traits without an example.",
    ecz: "New in the 2024 syllabus: expect Section A items and short Section B questions.",
    context: "Young entrepreneurs funded by CEEC (Citizens Economic Empowerment Commission).",
  },
  {
    code: "1.5.2", name: "Entrepreneurial Activities",
    facts: "Community activities: sport coaching, hair salons and barbershops, cosmetology, phone repair, tailoring, poultry, gardening, carpentry. Reasons: self-reliance, creating jobs, innovation, income, using local resources.",
    activity: "Class market day: groups produce and sell a simple product or service (popcorn, phone charging) and record costs and sales.",
    mistakes: "Naming activities without saying why they are entrepreneurial.",
    ecz: "New in the 2024 syllabus; good for CBC projects and SBA.",
    context: "Youth businesses at Kalabo market.",
  },
  // ── Form 2 ─────────────────────────────────────────────────────────────
  {
    code: "2.1.1", name: "Business Idea",
    facts: "Sources of ideas: hobbies and skills, family, problems in the community, books and media. SWOT analysis: Strengths and Weaknesses (inside), Opportunities and Threats (outside). A business plan: executive summary, business description, market analysis and marketing plan, operations, management, financial plan (start-up costs, projected sales and profit). It guides the owner and convinces lenders.",
    activity: "Each group picks a business idea, does a SWOT analysis on chart paper and writes a one-page business plan (a project for SBA).",
    mistakes: "Putting competitors under weaknesses (they are threats); a business plan with no figures.",
    ecz: "New in the 2024 syllabus: expect short questions on SWOT and contents of a business plan.",
    context: "A poultry project for the school; a youth applying for a CEEC loan.",
  },
  {
    code: "2.1.2", name: "Financing Businesses",
    facts: "Internal: personal savings, retained profits, selling assets. External: loans and overdrafts from banks, microfinance, trade credit, leasing, hire purchase, subletting, grants (CEEC), shares and debentures for companies, village banking, family and friends.",
    activity: "Guest talk by a bank or microfinance officer; groups compare the cost and conditions of three sources for their business idea.",
    mistakes: "Treating trade credit as a loan from a bank; forgetting the cost (interest) of each source.",
    ecz: "Section A and B items on sources of finance; older papers within business units.",
    context: "Village banking groups; CEEC youth empowerment funds; a Zanaco SME loan.",
  },
  {
    code: "2.1.3", name: "Business Ethics",
    facts: "Honesty, integrity, fairness, transparency, respect for customers, workers and the environment, paying taxes. Effects of non-adherence: loss of business and customers, fines, imprisonment, blacklisting (ZPPA), bad reputation.",
    activity: "Ethical case cards (selling expired goods, underpaying workers); groups decide and explain.",
    mistakes: "Listing ethics without an example from business.",
    ecz: "New in the 2024 syllabus: short questions.",
    context: "A supplier blacklisted by the Zambia Public Procurement Authority.",
  },
  {
    code: "2.1.4", name: "Fraud",
    facts: "Fraud: deceiving someone for gain. Common areas: online shopping scams, ATM card skimming, mobile-money scams (\"I sent money to you by mistake\"), phishing emails and SMS, hacking, fake investment schemes. Effects: loss of money, debt, bankruptcy. Report to the Zambia Police (Cyber Crime unit), ZICTA, the bank or mobile network. Safety: never share a PIN, two-step verification, update PINs, check sellers.",
    activity: "Spot-the-scam: learners sort real-looking SMS and adverts into genuine and fraudulent and say how they can tell.",
    mistakes: "Thinking only banks are targeted; reporting fraud to the wrong body.",
    ecz: "New in the 2024 syllabus: expect Section A and B items.",
    context: "Mobile-money scams on Airtel Money and MTN MoMo.",
  },
  {
    code: "2.1.5", name: "Wages and Salaries",
    facts: "Wages: paid per hour, day or week to manual workers; salaries: a fixed monthly amount. Methods: time rate, piece rate, overtime (time and a half), commission, bonus. Pay slip: basic pay, allowances, gross pay, deductions (statutory: PAYE income tax, NAPSA, NHIMA; voluntary: union dues, loans, insurance), net pay. Time cards record hours worked.",
    calc: "Time rate: hours × rate; overtime: extra hours × rate × 1.5; piece rate: units × rate; net pay = gross pay − deductions. Use the rates the question gives.",
    activity: "Prepare time cards and a wage sheet for a five-worker carpentry shop for one week; read a real pay slip (names removed).",
    mistakes: "Subtracting deductions before adding allowances; confusing gross and net pay; treating NAPSA as voluntary.",
    ecz: "New in the 2024 syllabus: expect short calculations in Section B.",
    context: "A teacher's pay slip with PAYE, NAPSA and NHIMA deductions; casual workers at a farm paid daily.",
  },
  {
    code: "2.1.6", name: "Personal Financial Management",
    facts: "Saving (bank accounts, mobile money savings, village banking/chilimba, traditional methods), investment (shares, bonds, Treasury bills, a business, property: a return with risk), budgeting (income and planned spending: individual, home, business, national), borrowing (reasons, terms: interest rate, period, collateral; dangers of over-borrowing), debt management (payment plan, budget, paying high-interest debt first), financial risk management (insurance, emergency fund, diversification, collateral, guarantor; social security: NAPSA, PSPF, Workers' Compensation, NHIMA). Saving keeps money safe; investing grows it with risk.",
    calc: "A budget: income − planned expenditure = surplus or deficit; simple interest = principal × rate × time; the total cost of a loan.",
    activity: "Each learner draws up a monthly budget for a family of five on a given income and suggests cuts to remove a deficit; compare saving K50 a week in a tin, a bank and village banking.",
    mistakes: "Using saving and investing as the same thing; a budget with no total; ignoring interest when comparing loans.",
    ecz: "New in the 2024 syllabus: expect Section B calculations (a budget, interest) and essays on saving and debt.",
    context: "Chilimba (rotating savings) at a market; Bank of Zambia financial literacy week; NAPSA pensions.",
  },
  {
    code: "2.2.1", name: "Methods of buying and selling on credit",
    facts: "Hire purchase (deposit and instalments; the buyer owns the goods only after the last payment; the seller can repossess), credit sale / deferred payment (the buyer owns the goods at once; the seller sues for unpaid instalments), lay-bye (goods kept until fully paid), credit cards, informal credit (\"kaloba\" — risky). Advantages: buy before saving; disadvantages: higher total cost, debt.",
    calc: "Hire purchase: total cost = deposit + instalments × number; HP charge (interest) = total HP price − cash price.",
    activity: "Compare a fridge's cash price with its hire-purchase price from a real shop advert; calculate the extra cost.",
    mistakes: "Saying the buyer owns hire-purchase goods at once; confusing lay-bye with hire purchase.",
    ecz: "Section C essay 2023: distinguish between hire purchase and credit sale [10].",
    context: "Furniture and phone shops in Mongu selling on hire purchase.",
  },
  {
    code: "2.3.1", name: "Concept of International Trade",
    facts: "Imports and exports (visible: goods; invisible: services such as tourism, insurance, transport). Importance: goods a country cannot produce, foreign exchange, markets, specialisation, jobs, cooperation. Challenges: language, distance, currencies and exchange rates, documents, customs duties, different laws and standards, risk of non-payment. Documents: indent (order from abroad), pro-forma invoice, bill of lading (sea: contract of carriage and document of title), air waybill, certificate of origin, consular invoice, bill of exchange, letter of hypothecation. Payment: banker's draft, telegraphic or electronic transfer, documentary credit (letter of credit). Balance of trade = visible exports − visible imports; balance of payments = all transactions (visible, invisible and capital). Correcting a deficit: import duties and quotas, export promotion, devaluation.",
    activity: "Map Zambia's main exports (copper, cobalt, sugar, tobacco, maize) and imports (fuel, machinery) and the routes through Dar es Salaam, Walvis Bay, Beira and Durban; match documents to their uses.",
    mistakes: "Confusing balance of trade with balance of payments; thinking a landlocked country cannot use sea transport.",
    ecz: "Section A (2024: unfavourable balance of trade = visible imports exceed visible exports); Section B 2024 Q3: match column A to B (indent, hypothecation letter, bill of lading, import duty, certificate of origin, bill of exchange) [5]; Section C 2023: difficulties of an importer of motor spares [10]; 2024: importance of foreign trade [10].",
    context: "Copper exports through Dar es Salaam; a Mongu trader importing goods from South Africa.",
  },
  {
    code: "2.4.1", name: "Zambia Revenue Authority (ZRA)",
    facts: "ZRA collects taxes for the government: income tax (PAYE, company tax, turnover tax), VAT, customs duty and excise duty, property transfer tax; it controls imports and exports at borders (customs), issues TPINs, runs bonded warehouses and fights smuggling. Tax compliance: registering for a TPIN, filing returns on time (TaxOnline), paying, keeping records, issuing receipts and Smart Invoices.",
    activity: "Learners register a pretend business for a TPIN on a printed form and work out a simple turnover tax at a given rate.",
    mistakes: "Saying ZRA spends the taxes; confusing customs duty (imports) with excise duty (goods made locally such as beer and fuel).",
    ecz: "Section B (2023: customs and excise, bonded warehouses, clearance in a word-list question); older papers within international trade.",
    context: "ZRA at Kasumbalesa and Chirundu borders; Smart Invoice receipts in shops.",
  },
  {
    code: "2.5.1", name: "Electronic Commerce (E-Commerce)",
    facts: "Buying and selling online: online shops and marketplaces, social-media selling (WhatsApp, Facebook), electronic payments (mobile money, cards, e-wallets), digital marketing. Features: a digital platform, a virtual store, electronic payment, the internet, delivery. Advantages: open 24 hours, wide market, low costs; disadvantages: fraud, no inspection of goods, internet costs, delivery problems.",
    activity: "Groups design a WhatsApp catalogue or a simple online shop page for a school product and agree how payment and delivery will work safely.",
    mistakes: "Listing only advantages; thinking e-commerce needs a website only.",
    ecz: "New in the 2024 syllabus: expect Section A and B items; Section A 2024 asks what email does NOT do.",
    context: "Selling chitenge clothes on Facebook Marketplace; paying ZESCO units by mobile money.",
  },
  {
    code: "2.6.1", name: "Consumer Education and Awareness",
    facts: "Why protect consumers: exploitation and harm to health. Exploitative tendencies: underweight goods, overpricing, misleading price reductions, expired or substandard goods, counterfeit goods, false adverts. Ways: advocacy, sensitisation, reporting, laws (the Competition and Consumer Protection Act). Organisations: CCPC (Competition and Consumer Protection Commission), ZABS (Zambia Bureau of Standards), ZEMA, ZAMRA (medicines), local councils (health inspectors), consumer associations.",
    activity: "Shop survey: learners check expiry dates, weights and labels of five products at a local shop (with permission) and write a consumer report.",
    mistakes: "Naming ZRA as a consumer-protection body; confusing quality goods with expensive goods.",
    ecz: "Older papers: quality vs substandard goods, counterfeit goods [3]; expect Section A on CCPC and ZABS.",
    context: "CCPC recalls of expired goods; ZABS marks on mealie meal bags.",
  },
  // ── Form 3 ─────────────────────────────────────────────────────────────
  {
    code: "3.1.1", name: "Types of Business Units",
    facts: "Private sector: sole trader (one owner, unlimited liability, most common), partnership (2–20 partners, deed, unlimited liability), cooperative (members, one member one vote, dividends on purchases or produce), private limited company (Ltd: 1–50 members, shares not sold to the public), public limited company (PLC: at least 7 shareholders, shares sold to the public on the Lusaka Securities Exchange, board of directors elected at the AGM). Public sector: public corporations and parastatals (ZESCO, Zambia Railways, Zampost) owned by government and run by a board for the public. Registration: business name and company registration with PACRA, TPIN with ZRA, licences from the council, ZPPA for government suppliers. Statutory bodies: PACRA, NAPSA, ZRA, ZPPA, ZEMA, ZABS.",
    activity: "Each group researches one business unit and presents its formation, ownership, control, liability and dissolution; practise PACRA registration on the online form (without submitting).",
    mistakes: "Saying a sole trader has limited liability; mixing up the private sector and a private limited company; thinking shareholders run a PLC day to day.",
    ecz: "Section A every year (2024: debentures, board of directors); Section B 2023 similarities of sole trader and partnership [3], 2024 describe a public limited company [3]; Section C 2023 why sole trade is common [10], 2024 features of public corporations [10]; older papers Q4 every year.",
    context: "A sole trader at Kalabo market, a family partnership, Zambeef PLC on the LuSE, ZESCO as a public corporation.",
  },
  {
    code: "3.2.1", name: "Capital Market Securities",
    facts: "Capital market: where long-term finance is raised and traded (the Lusaka Securities Exchange, LuSE). Instruments: ordinary and preference shares, debentures (loans to a company with fixed interest, often secured on assets; holders are creditors, not owners), government bonds, stocks. Players: stockbrokers (agents for buyers and sellers), dealers (buy and sell for themselves for profit), quoted companies, investors, banks. Share prices rise with good profits and discoveries and fall with bad news and political risk.",
    activity: "Class share game: each group \"buys\" shares of three LuSE companies using real prices, follows the news for two weeks and reports gains or losses.",
    mistakes: "Saying debenture holders own the company; confusing brokers and dealers.",
    ecz: "Section A every year; Section B 2024 Q5: effect of news on share prices [3]; Section C 2023 functions of LuSE [10], 2024 debenture holder vs shareholder [10]; older papers Q5.",
    context: "LuSE-listed companies (Zambeef, Zanaco, Airtel Zambia); government bonds sold by the Bank of Zambia.",
  },
  {
    code: "3.2.2", name: "Regulation of Capital Market",
    facts: "The Securities and Exchange Commission (SEC) regulates the capital market: licenses exchanges, brokers and dealers, approves new issues (prospectus), protects investors, stops insider trading and fraud, keeps the market fair.",
    activity: "Learners study a prospectus extract and list what SEC requires a company to disclose.",
    mistakes: "Saying the Bank of Zambia licenses stockbrokers.",
    ecz: "Expect Section A items on SEC's functions.",
    context: "SEC Zambia warnings about unlicensed investment schemes.",
  },
  {
    code: "3.3.1", name: "Banking and non-Banking Institutions",
    facts: "Banking: commercial banks (Zanaco, Stanbic, FNB, Absa), building societies (ZNBS: mortgages), development banks (DBZ), the central bank (BoZ). Non-banking: insurance companies, bureaux de change, mobile money providers, microfinance institutions, pension funds, savings and credit cooperatives.",
    activity: "Field visit or guest from a local bank branch or mobile-money agent; learners list the services each type offers.",
    mistakes: "Calling a mobile money agent a bank; mixing a building society with a commercial bank.",
    ecz: "Section A and Section B word lists (2024: bureau de change, clearing houses).",
    context: "Mobile-money agents in Kalabo, the only bank branches in Mongu.",
  },
  {
    code: "3.3.2", name: "Services offered by Banking Institutions",
    facts: "Safekeeping of money and valuables, accounts, loans and overdrafts, foreign exchange, ATMs, advice, night safes. Accounts: current (cheques, withdraw any time, overdraft, no interest), savings (interest, limited withdrawals), fixed deposit (higher interest, money locked for a term). Means of payment: cheque, credit transfer, standing order (fixed amount at fixed times), direct debit (amount and timing set by the payee), electronic funds transfer, debit and credit cards, banker's draft. Opening an account: ID (NRC), proof of address, photos, initial deposit. Customers' rights: secrecy, statements, fair charges. Loan factors: amount, collateral, purpose, credit-worthiness.",
    activity: "Pairing game: scenarios (a trader paying rent every month; a pensioner saving) matched with the right account or means of payment.",
    mistakes: "Confusing standing order and direct debit; saying a current account earns interest.",
    ecz: "Section A every year (2023: current account; 2024: cheque, factors for a loan); Section B 2024 Q7 (counterfoils, credit transfers, credit cards); Section C 2023: benefits of a cheque [10]; older papers Q7 (savings and fixed deposit accounts).",
    context: "A teacher's salary paid by credit transfer into Zanaco; school fees paid by standing order.",
  },
  {
    code: "3.3.3", name: "Documents used in Banking",
    facts: "Deposit (paying-in) slip, withdrawal slip, cheque (drawer, drawee bank, payee; crossed cheques must go into an account; open cheques can be cashed; post-dated, stale and dishonoured cheques; the counterfoil stays in the cheque book as a record), bank statement.",
    activity: "Fill in specimen deposit slips, withdrawal slips and cheques correctly (amounts in words and figures, dates, signatures) and spot the errors in a faulty cheque.",
    mistakes: "Mixing drawer and drawee; different amounts in words and figures.",
    ecz: "Section B (2024: counterfoils); Section A cheque items; older papers: types of cheques [2].",
    context: "A shop owner banking takings at Zanaco Mongu.",
  },
  {
    code: "3.3.4", name: "Trends in Banking",
    facts: "Online and internet banking, mobile banking apps and USSD, digital wallets, mobile money linked to banks, agency banking, biometric technology, contactless cards, cryptocurrency (not legal tender in Zambia), personalised banking. Challenges: network failures, scams and fraud, internet access and cost, digital literacy.",
    activity: "Review the features of two banking apps (screenshots) and list benefits and risks; role-play a safe transfer.",
    mistakes: "Saying cryptocurrency is issued by the Bank of Zambia.",
    ecz: "New in the 2024 syllabus: expect Section A and B items.",
    context: "Zanaco Xpress, Airtel Money and MTN MoMo; ATMs in Mongu.",
  },
  {
    code: "3.3.5", name: "Central Bank (Bank of Zambia)",
    facts: "Bank of Zambia: issues the kwacha, banker to the government and to commercial banks, lender of last resort, controls money supply and inflation (policy rate), supervises and licenses banks and financial institutions, manages foreign reserves, runs the national payment and clearing systems (ZIPSS, the clearing house), sells government securities.",
    activity: "Guest talk or video on BoZ; learners trace how a cheque from a Stanbic customer paid into Zanaco is cleared.",
    mistakes: "Saying the Bank of Zambia gives loans to ordinary customers.",
    ecz: "Section A and short Section B items.",
    context: "BoZ Monetary Policy Committee announcements.",
  },
  {
    code: "3.4.1", name: "Purpose of Insurance",
    facts: "Insurance: pooling of risks; many pay premiums so the few who suffer a loss are compensated. Importance: peace of mind, business confidence, collateral for loans, investment of funds, jobs. Insurable risks (can be calculated: fire, theft, accidents, marine). Non-insurable risks: illegal acts, bad management, changes in fashion or demand, war in many policies, losses deliberately caused.",
    activity: "Learners list the risks facing a market trader and sort them into insurable and non-insurable.",
    mistakes: "Saying insurance prevents losses; calling bad management insurable.",
    ecz: "Section B 2020 specimen: non-insurable risks [3]; 2023: three examples of insurable risks [3]; older papers Q9: purpose of insurance [4].",
    context: "A minibus owner insuring his bus; a farmer's crops and livestock.",
  },
  {
    code: "3.4.2", name: "Principles of Insurance",
    facts: "Insurable interest (you must lose financially), utmost good faith (uberrimae fidei: disclose every material fact), proximate cause (the nearest cause of the loss must be insured), indemnity (restored to the position before the loss, no profit), subrogation (after paying, the insurer takes over the insured's rights to recover from a third party), contribution (insurers share a loss when one item is insured with several). Indemnity does not apply to life assurance.",
    activity: "Case stories (a car insured twice; a fire caused by an uninsured storm) where groups name the principle that decides the claim.",
    mistakes: "Confusing subrogation with contribution; applying indemnity to life policies.",
    ecz: "Section B 2024 Q9: explain subrogation [3]; older papers Q9 every year (subrogation, the principle applying to Mrs Lungowe's insurance).",
    context: "A truck insured with Madison General; a claim after a road accident on the Mongu–Lusaka road.",
  },
  {
    code: "3.4.3", name: "Insurance Covers",
    facts: "Life assurance (whole life, endowment, term), accident, motor (third party — compulsory — and comprehensive), fire, health, marine (hull, cargo, freight), burglary and theft, fidelity guarantee, goods in transit, crop and livestock. Brokers advise clients and find the best policy for a commission. Taking out cover: proposal form (utmost good faith) → premium quoted → cover note → policy. Claim: inform the insurer and police (theft, accident), claim form, assessor's report, compensation.",
    calc: "Premium = rate × sum insured (e.g. K2.50 per K100); under-insurance: compensation = loss × sum insured ÷ value of the property (when the question gives an average clause).",
    activity: "Fill in a specimen proposal form and claim form for a stolen motorbike; act out the claim with an assessor.",
    mistakes: "Treating the cover note as the policy; mixing life assurance and accident insurance.",
    ecz: "Section C 2023: steps in taking out an insurance cover [10]; older papers: endowment policy, hull and freight insurance, features of fire insurance [6]; Section A: the insured.",
    context: "ZSIC, Madison and Professional Insurance offices in Mongu.",
  },
  {
    code: "3.4.4", name: "Insurance Regulator (Pensions and Insurance Authority- PIA)",
    facts: "The Pensions and Insurance Authority (PIA) licenses and supervises insurance companies, brokers and pension funds, protects policy holders and pensioners, handles complaints and sets rules.",
    activity: "Learners read a PIA public notice and say how it protects them.",
    mistakes: "Saying the Bank of Zambia regulates insurance companies.",
    ecz: "New in the 2024 syllabus: expect Section A.",
    context: "PIA's list of licensed insurers.",
  },
  // ── Form 4 ─────────────────────────────────────────────────────────────
  {
    code: "4.1.1", name: "Importance of Communication",
    facts: "Communication: passing information between people. In trade: enquiries and orders, advertising, banking and payments, contacting suppliers and customers quickly, coordinating transport, cutting costs and delays.",
    activity: "Two groups place the same order: one by letter, one by phone or WhatsApp; compare speed, cost and the record left.",
    mistakes: "Listing methods instead of importance.",
    ecz: "Older papers Q8: define communication; Section A items.",
    context: "A Kalabo trader ordering stock from Mongu by phone.",
  },
  {
    code: "4.1.2", name: "Postal Services",
    facts: "Zampost services: post office boxes, private bags, registered mail (valuables, compensation), recorded delivery (proof of delivery, signature), express mail (EMS), courier, cash on delivery, money orders and postal orders, parcels, agency services (paying ZESCO and water bills, pensions), circulars, philately (stamp collecting), data post.",
    activity: "Visit a post office or read Zampost's service list; match items to send (a passport, a parcel, school reports) with the right service.",
    mistakes: "Confusing registered mail and recorded delivery.",
    ecz: "Section B 2024 Q8: brief notes on recorded delivery [4]; Section A 2024: philately; older papers Q8: circulars, cash on delivery, data post, post boxes [4 each].",
    context: "Zampost Kalabo and Mongu; courier companies on the Mongu road.",
  },
  {
    code: "4.1.3", name: "Telecommunication Services",
    facts: "Telephone, fax (sends an exact copy of a document), radio message, cellular phones and SMS, video and conference calls, computer, email, networking and the internet, social media.",
    activity: "Learners plan how a business would use three telecommunication services and the cost of each.",
    mistakes: "Saying email translates languages; forgetting the costs and network problems.",
    ecz: "Section A 2024 (fax, what email does NOT do); older papers Q8: telecommunication services used by business [4], fax, SMS, telex.",
    context: "Airtel, MTN and Zamtel networks; video conferencing for meetings.",
  },
  {
    code: "4.1.4", name: "Regulators of Communication Services (Zambia Information and Communication Technology Authority)",
    facts: "ZICTA licenses and regulates postal, courier, telecommunication and internet services, allocates radio frequencies, registers SIM cards, protects consumers, enforces cyber-security and electronic communication laws (fighting cyber crime).",
    activity: "Learners list ZICTA rules they follow already (SIM registration) and why each exists.",
    mistakes: "Saying ZICTA runs the mobile networks.",
    ecz: "New in the 2024 syllabus: expect Section A.",
    context: "ZICTA's SIM registration drive; reporting scam numbers.",
  },
  {
    code: "4.1.5", name: "Trends in Communication",
    facts: "Social media for marketing and customer care, smartphones and tablets, touch interfaces, video calls, cloud services, artificial intelligence chat services.",
    activity: "Each group uses a trend (a WhatsApp Business catalogue) to complete a mock order with another group.",
    mistakes: "Listing trends without the business use.",
    ecz: "New in the 2024 syllabus.",
    context: "Traders using WhatsApp Business in Lusaka.",
  },
  {
    code: "4.2.1", name: "Importance of Transport",
    facts: "Transport moves goods and people from where they are produced to where they are needed (place utility): widens markets, enables specialisation and large-scale production, links producers to raw materials, creates jobs, helps tourism, lowers prices of perishables.",
    activity: "Learners trace how goods reach Kalabo (road, the pontoon or bridge over the Zambezi) and what happens in the rainy season.",
    mistakes: "Listing modes of transport when asked for importance.",
    ecz: "Section C 2024: how transport helps a trader of wines and spirits [5]; Section A items.",
    context: "The Mongu–Kalabo road; goods to Western Province.",
  },
  {
    code: "4.2.2", name: "Modes of Transport",
    facts: "Road (door to door, flexible, cheap for short distances; accidents, bad roads), rail (bulky goods over long distances: Zambia Railways, TAZARA), air (fast, for perishables, valuable and urgent goods; expensive), pipeline (oil and gas: TAZAMA from Dar es Salaam to Ndola; continuous, cheap to run, one product), water (bulky goods, cheap; slow: Lake Tanganyika at Mpulungu, the Zambezi). Choice depends on cost, speed, nature of the goods (perishable, fragile, bulky, valuable), distance, urgency, safety, availability. Own fleet vs hired transport.",
    activity: "Groups choose and justify the mode for five consignments (fresh fish from Mongu to Lusaka, copper to Dar es Salaam, fuel, medicines to a remote clinic, maize to Malawi).",
    mistakes: "Choosing air for bulky cheap goods; listing advantages without the goods they suit.",
    ecz: "Section A every year (2024: urgency; pipelines); Section B 2020 specimen: why a Chisamba vegetable farmer should use road transport [3]; 2024 Q6: own fleet, tankers, consignment note; older papers Q6 (pipelines, goods carried by air).",
    context: "TAZAMA pipeline, TAZARA railway, Kenneth Kaunda International Airport, the Mongu–Lusaka road.",
  },
  {
    code: "4.2.3", name: "Documents used in Transportation",
    facts: "Tickets, consignment note (road or rail: goods sent by hired transport), bill of lading (sea: receipt, contract of carriage and document of title), air waybill, charter party (hiring a whole ship or aircraft), shipping note, freight note, manifest, delivery note.",
    activity: "Prepare a consignment note for goods sent by bus courier from Mongu to Lusaka.",
    mistakes: "Using a bill of lading for road transport.",
    ecz: "Section B 2024 Q6 (consignment note); older papers Q6: five documents used in transport [5].",
    context: "Bus couriers on the Mongu–Lusaka route.",
  },
  {
    code: "4.2.4", name: "Containerisation",
    facts: "Goods packed in standard sealed metal containers moved by road, rail and sea without unpacking: less theft and damage, faster loading by cranes, lower insurance, easy transfer between modes; but costly equipment, special ports and lorries, and empty containers to return. Dry ports (inland container depots).",
    activity: "Model containers from boxes moved between a toy truck and \"ship\"; list the savings.",
    mistakes: "Saying containers suit every kind of goods (live animals, bulk liquids).",
    ecz: "Expect Section B and C items on its importance.",
    context: "Containers from Dar es Salaam to the dry port in Lusaka.",
  },
  {
    code: "4.2.5", name: "Trends in Transport",
    facts: "One-stop border posts (Chirundu, Kazungula: one stop for both countries' customs), more courier services, electric vehicles, drones for medicines, unmanned (driverless) vehicles, tracking of goods by GPS, online booking of buses.",
    activity: "Research and present one trend and how it helps a Zambian trader.",
    mistakes: "Naming a trend without the benefit to trade.",
    ecz: "New in the 2024 syllabus.",
    context: "The Kazungula bridge and one-stop border post; drones delivering blood samples.",
  },
  {
    code: "4.3.1", name: "Importance of Warehousing",
    facts: "Warehousing stores goods from production until they are needed (time utility): continuous production, stable prices for seasonal goods (maize, FRA sheds), bulk buying, safety, preparing goods (packing, grading). Types: private (manufacturers', wholesalers', retailers'), public warehouses, bonded warehouses (imported goods stored under customs control until duty is paid; the duty is deferred and goods can be re-exported without duty), cold storage, cash and carry warehouses, Food Reserve Agency sheds.",
    activity: "Visit or study an FRA depot or a shop's store room: what is stored, for how long and why.",
    mistakes: "Confusing a bonded warehouse with a public warehouse; saying warehousing adds place utility.",
    ecz: "Section A every year (wholesaler's warehouse); Section B 2023 Q6 (bonded warehouses, clearance); Section C 2023 importance of warehousing [10]; 2024: how warehousing helps a trader of wines and spirits [5]; older papers Q6 (cold storage, cash and carry).",
    context: "FRA maize sheds in Western Province; bonded warehouses at border posts.",
  },
  {
    code: "4.3.2", name: "Trends in Warehousing",
    facts: "Warehouse automation (conveyors, robots), automated inventory tracking (barcodes, RFID, warehouse software), cold-chain storage, shared and rented warehouse space, just-in-time delivery.",
    activity: "Learners set up a barcode or a spreadsheet stock card for the school store.",
    mistakes: "Listing trends without saying how they cut costs or losses.",
    ecz: "New in the 2024 syllabus.",
    context: "Supermarket distribution centres in Lusaka.",
  },
  {
    code: "4.4.1", name: "Importance of Advertising",
    facts: "Advertising informs customers about goods and services, persuades them to buy, launches new products, increases sales (lowering the unit cost through large-scale production), builds brands, creates jobs and funds the media. Criticisms: raises costs, can mislead, encourages wasteful buying.",
    activity: "Learners collect three adverts and say what each wants the buyer to know and do.",
    mistakes: "Saying advertising itself makes a product better.",
    ecz: "Section A 2024 (increased sales lower unit cost); Section B 2024 Q10 true or false on advertising [5]; Section C 2023 importance of advertising [10], 2024 for a trader [5].",
    context: "Adverts on ZNBC and Radio Lyambai; billboards in Mongu.",
  },
  {
    code: "4.4.2", name: "Modes of Advertising",
    facts: "Print media (newspapers, magazines, flyers and leaflets, brochures, posters, billboards), electronic media (radio — widest reach in rural areas —, television — sight, sound and movement —, cinema, internet and social media, SMS), exhibitions and trade fairs (Zambia International Trade Fair in Ndola, the Agricultural and Commercial Show). Choice depends on the target audience, cost, reach, the product and the message.",
    activity: "Groups choose and justify the medium for five products (a new fruit drink, a school open day, farm fertiliser, a hair salon, a new phone).",
    mistakes: "Choosing television for a rural audience without electricity; not giving a reason.",
    ecz: "Section A 2024 (leaflets for schools); Section B 2023 Q10: why a new fruit drink would use television [5]; older papers Q10: factors in choosing the medium [5], five modes and why each product suits its medium.",
    context: "Radio Lyambai in Western Province; the Ndola trade fair.",
  },
  {
    code: "4.4.3", name: "Types of Advertising",
    facts: "Informative (facts: price, features, where to buy; government notices), persuasive (makes people want to buy, using appeals), collective or generic (a whole industry: \"Drink milk\", \"Buy Zambian\"), competitive (compares with rivals).",
    activity: "Sort a pile of adverts into the four types and explain.",
    mistakes: "Treating informative and persuasive adverts as the same.",
    ecz: "Section A and B items; older papers Q10.",
    context: "\"Proudly Zambian\" campaigns; mobile-network price wars.",
  },
  {
    code: "4.4.4", name: "Methods of Appeal",
    facts: "Romance, personality (a celebrity or a respected person endorses the product), excellence or quality, fear, humour, health, fashion and status, window display, free gifts. Designing an advert: target audience, a clear message, the appeal, the medium, the cost, the law and ethics.",
    activity: "Design an advert for a school product using a chosen appeal; the class says which appeal it uses.",
    mistakes: "Confusing the appeal with the medium.",
    ecz: "Section A 2024: celebrity endorsement = personality appeal.",
    context: "A musician advertising a mobile network.",
  },
  {
    code: "4.4.5", name: "Ethics in Advertising",
    facts: "Adverts should be legal, honest, decent and truthful; not mislead, exploit children or offend. Control: government laws (CCPC on misleading adverts, ZAMRA on medicines), the Independent Broadcasting Authority, advertising associations, the media's own rules, whistle-blowers and consumer complaints.",
    activity: "Judge three real-looking adverts against the four ethics and rewrite one that misleads.",
    mistakes: "Saying every advert is dishonest.",
    ecz: "Section B 2024 true or false (advertising can be misleading); new emphasis in the 2024 syllabus.",
    context: "CCPC fines for misleading price reductions.",
  },
  {
    code: "4.4.6", name: "Sales promotion",
    facts: "Short-term ways to increase sales: point-of-sale displays, free samples, loyalty programmes and points, loss leaders (goods sold below cost to attract customers), discounts and price cuts, competitions, free gifts, branding and packaging, digital billboards, after-sales service.",
    activity: "Plan a one-day sales promotion for the school tuck shop and measure the change in sales.",
    mistakes: "Confusing sales promotion with advertising in general; thinking loss leaders make a loss for the shop overall.",
    ecz: "Expect Section B and C items.",
    context: "Shoprite Xtra Savings card; promotions on mobile networks.",
  },
  {
    code: "4.4.7", name: "Trends in Advertising",
    facts: "Digital billboards, content marketing, social-media and influencer advertising, targeted online adverts, SMS and WhatsApp marketing.",
    activity: "Create a short social-media advert (a poster or a 30-second script) for a local business.",
    mistakes: "Naming a trend without its advantage.",
    ecz: "New in the 2024 syllabus.",
    context: "Digital billboards on Lusaka's Great East Road.",
  },
];

/** How ECZ sets Commerce, from the papers studied. */
export const COMMERCE_PAPERS = `HOW ECZ SETS COMMERCE, from the 12 papers of 2016–2024:
- Current format (2020 specimen, 2023, 2024): ONE paper, 2 hours 30 minutes, 100 marks, three sections.
  - Section A [20 marks]: 20 multiple-choice questions (A–D), 1 mark each, roughly in syllabus order: commerce and production, retail and wholesale, contracts, foreign trade, business units and the stock exchange, transport, warehousing, banking, communication and the post, insurance, advertising. Many ask for the item that is NOT a feature ("Which is NOT a function of a retailer?").
  - Section B [40 marks]: ten COMPULSORY short questions of 3–6 marks each, "[Total: n marks]", one syllabus area each, in syllabus order, and in VARIED forms: true or false (five statements); match column A with column B; complete sentences from a word list in a box (more words than blanks); "three of the statements below are correct and two incorrect: write the correct statements"; calculate from a document (an invoice: quantity × unit price, trade discount, total); describe or explain briefly; write brief notes on; a short scenario ("Dabwitso is a fruit and vegetable farmer in Chisamba. Explain briefly why he should use road transport.").
  - Section C [40 marks]: FIVE essay questions of 20 marks; candidates answer only TWO. Each is (a) [10] + (b) [10], or four parts of [5], usually on two different areas, often led by a scenario ("Mr Phiri is an importer of motor spares. Explain the difficulties he experiences…", "Explain how advertising, banking, transport and warehousing would help a trader of wines and spirits").
- Older format (2016–2020 GCE): ten structured questions of 20 marks, one per area in syllabus order (Q1 production and commerce, Q2 contracts and retail, Q3 foreign trade, Q4 business units, Q5 stock exchange, Q6 transport and warehousing, Q7 banking, Q8 communication, Q9 insurance, Q10 advertising), each split (a), (b), (c) with an invoice or document calculation in Q2.
- Command words and marks: Name / State / List / Give [1 per point]; Define / What is meant by [2–3]; Describe / Explain [2 per point: the point and its development] — a 10-mark essay part wants about FIVE developed points; Distinguish / Differentiate [2 per difference, both sides]; Calculate [method and answer, with K]; Outline [1–2 per point].
- Zambian content throughout: LuSE, PACRA, ZRA, ZABS, CCPC, Bank of Zambia, Zampost, ZICTA, TAZARA, TAZAMA, Zambian names (Dabwitso, Mr Phiri, Mrs Lungowe, Paul Mukupa), kwacha amounts.`;

const RULES: Record<string, string> = {
  lessonPlan: `HOW TO PLAN A COMMERCE LESSON (follow these inside the lesson plan layout):
- Introduction: a hook from Zambian trade the learners know (the local market, a mobile-money agent, a bus courier, an advert on Radio Lyambai) with a question ("Why does the shop in Kalabo charge more than the wholesaler in Mongu?").
- Lesson Development: the key FACTS of the sub-topic, each with a Zambian example; where the sub-topic has a CALCULATION, one worked example with kwacha amounts, step by step.
- At least one Activity row is the entry's ACTIVITY (a role play, real documents, a visit or guest, a survey, a small project), done in groups, with what each group produces.
- Teaching and Learning Materials: real or specimen documents (invoices, deposit slips, proposal forms), adverts, newspapers, a phone for research where allowed.
- Assessment Criteria: observable, e.g. "Learners correctly complete an invoice with a 10% trade discount".
- Exercise: 2 or 3 ECZ Section B style questions (a true-or-false set, a matching item, a short scenario to explain); in the teacher's role, name the common mistake to watch for (from the entry's MISTAKES).`,
  homework: `COMMERCE HOMEWORK (the ## Homework section of the lesson plan):
- Two short ECZ Section B style questions on the lesson (for example a five-statement true-or-false set, a match-column-A-with-column-B item or a word-list completion, and a short scenario question to explain), or one invoice or wages calculation where the sub-topic has one; about 10 marks with the marks in brackets.
- End with "**Answers (for the teacher):**" giving every answer and the mark for each part.`,
  schemeOfWork: `COMMERCE SCHEME OF WORK:
- In Learning Activities, include each sub-topic's ACTIVITY (a role play, a visit, a guest speaker, a project such as the school tuck shop or a business plan) so every week has active work.
- In Teaching and Learning Materials, name the documents, adverts and resources needed.
- Give more weeks to what ECZ tests most (see each entry's ECZ line): retail and wholesale trade and their documents, business units, the stock exchange, banking, insurance, transport, warehousing, communication and advertising.`,
  assessment: `COMMERCE TESTS:
- Follow HOW ECZ SETS COMMERCE above. For a full paper use the current format: Section A multiple choice, Section B ten short compulsory questions in the VARIED ECZ forms (true or false, matching, word list, correct statements, a document calculation, describe, a short scenario), Section C essays of 20 marks with a choice ("Answer only two"). For a shorter test, keep the same kinds of question in proportion.
- Every word list has more words than blanks; every matching item has one extra option or an equal number used once; every true-or-false set mixes true and false.
- Calculations (invoices with trade and cash discount, wages, budgets, hire purchase, insurance premiums) give every figure needed and work out exactly in kwacha.
- Test the sub-topics in the entries below in the way their ECZ line describes, and use their MISTAKES to write plausible wrong options.
- In the marking key: Section A as a table; Section B every answer (the correct letter, word or statement for each item, every value of a calculation with its working); Section C a numbered list of marking points for each part, MORE points than needed, "any five points, 2 marks each: 1 for the point, 1 for the explanation".`,
  learnerNotes: `COMMERCE LEARNER NOTES:
- For every idea: what it is, why it matters to trade, and a Zambian example (a business, an institution such as PACRA, ZRA, LuSE, BoZ, ZICTA, PIA, Zampost, CCPC).
- Comparisons (hire purchase and credit sale, shares and debentures, standing order and direct debit) as a Markdown table.
- Every calculation (invoices and discounts, wages, budgets, hire purchase, premiums) with a worked example step by step in kwacha.
- Add a "Watch out" box for the entry's MISTAKES and an "In the exam" box saying how ECZ asks about it (from the entry's ECZ line), without naming years.`,
  recordOfWork: "",
};

export const isCommerce = (subject?: string) => /commerce/i.test(subject ?? "");

export const COMMERCE_GUIDE = makeGuide<CommerceEntry>({
  label: "COMMERCE",
  forWhat: "O Level Commerce",
  entries: COMMERCE_ENTRIES,
  is: isCommerce,
  papers: COMMERCE_PAPERS,
  rules: RULES,
  full: (e) =>
    [
      `### ${e.code} ${e.name}`,
      `FACTS: ${e.facts}`,
      e.calc && `CALCULATION: ${e.calc}`,
      `ACTIVITY: ${e.activity}`,
      `MISTAKES: ${e.mistakes}`,
      `ECZ: ${e.ecz}`,
      `CONTEXT: ${e.context}`,
    ]
      .filter(Boolean)
      .join("\n"),
  brief: (e) => `- ${e.code} ${e.name}: ACTIVITY: ${e.activity} ECZ: ${e.ecz}`,
  remedial: (e) => `${e.code} ${e.name}\nCommon mistakes: ${e.mistakes}\nA different way to teach it: ${e.activity}\nKey facts: ${e.facts}`,
});

export const commerceGuideBlock = COMMERCE_GUIDE.block;
export const commerceMistakesFor = COMMERCE_GUIDE.mistakesFor;
