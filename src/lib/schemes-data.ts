// Seed data: real Government of India schemes with eligibility rules.
// Sources: respective ministry portals / india.gov.in / myscheme.gov.in
// (figures as published by the ministries; last verified 2026-12-04).
//
// eligibilityNotes documents anything the structured fields cannot express
// (AND/OR rules, exceptions, state top-ups) — shown to users verbatim so
// the criteria are never silently simplified.

export type SchemeSeed = {
  code: string;
  name: string;
  department: string;
  description: string;
  benefits: string;
  howToApply: string;
  documents: string;
  categories: string;
  minAge: number | null;
  maxAge: number | null;
  genders: string | null;
  occupations: string | null;
  maxIncome: number | null;
  socialCategories: string | null;
  states: string | null;
  minLandAcres: number | null;
  requiresDisability: boolean;
  governmentLevel: string;
  officialWebsite: string | null;
  applicationProcess: string;
  lastVerifiedAt: string; // ISO date
  eligibilityNotes?: string;
  verificationRequired?: boolean; // selection depends on a government list/committee
};

export const SCHEMES: SchemeSeed[] = [
  {
    code: "PMKISAN",
    name: "PM-KISAN Samman Nidhi",
    department: "Ministry of Agriculture & Farmers Welfare",
    description:
      "Income support of ₹6,000 per year paid in three equal instalments directly to the bank accounts of landholding farmer families.",
    benefits: "₹6,000/year in 3 instalments of ₹2,000 each, paid directly to your bank account.",
    howToApply:
      "Register on the PM-KISAN portal with your Aadhaar, land record and bank account; verification is done by your local revenue officer.",
    documents: "Aadhaar card, Land ownership record (Khatauni/7-12), Bank passbook, Mobile number",
    categories: "agriculture,finance",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: "farmer",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: 0.5,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmkisan.gov.in",
    applicationProcess:
      "1. Open the PM-KISAN portal and choose 'New Farmer Registration'\n2. Enter your Aadhaar, state and land record details\n3. Complete e-KYC at a CSC or via Aadhaar OTP\n4. Your land record is verified by the local revenue officer\n5. Instalments begin after your name appears in the beneficiary list",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Excludes institutional landholders, income-tax payers and serving/retired government employees above Group D. Applies to landholding farmer families only.",
  },
  {
    code: "PMJAY",
    verificationRequired: true,
    name: "Ayushman Bharat PM-JAY",
    department: "National Health Authority",
    description:
      "World's largest health assurance scheme: cashless secondary and tertiary care hospitalisation cover for low-income families at empanelled public and private hospitals.",
    benefits: "Up to ₹5,00,000 health cover per family per year, cashless treatment at 29,000+ empanelled hospitals.",
    howToApply:
      "Check if your family is on the SECC beneficiary list at the nearest CSC (Common Service Centre) with your Aadhaar; get the Ayushman card made free of cost.",
    documents: "Aadhaar card, Ration card, SECC / income proof",
    categories: "health",
    minAge: null,
    maxAge: null,
    genders: null,
    occupations: null,
    maxIncome: 300000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmjay.gov.in",
    applicationProcess:
      "1. Check your name on the beneficiary list at pmjay.gov.in or the Ayushman app\n2. Visit the nearest CSC or empanelled hospital Ayushman desk with Aadhaar\n3. Complete e-KYC (fingerprint or OTP)\n4. Get your Ayushman card printed free of cost\n5. Present the card at any empanelled hospital for cashless treatment",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Deprivation criteria from the SECC list apply (housing, occupation, or social category based) — final inclusion is determined by the National Health Authority. Age 70+ are now covered regardless of income under the universal senior cover.",
  },
  {
    code: "PMAYG",
    verificationRequired: true,
    name: "PM Awas Yojana – Gramin",
    department: "Ministry of Rural Development",
    description:
      "Housing assistance for rural households who do not own a pucca house, to build a durable home with basic amenities.",
    benefits: "₹1.20 lakh (plains) / ₹1.30 lakh (hilly areas) construction assistance + 90 days MGNREGA wages + toilet grant.",
    howToApply:
      "Apply through your Gram Panchayat or block office; the household is verified against the SECC/Awaas+ list and sanctioned state-wise.",
    documents: "Aadhaar card, Job card, Bank passbook, Land document or allotment proof",
    categories: "housing",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmayg.nic.in",
    applicationProcess:
      "1. Approach your Gram Panchayat or block office with your details\n2. Household gets verified against the SECC/Awaas+ permanent wait list\n3. Sanction letter issued after geotagging and verification\n4. Instalments are released at construction milestones (with geo-tagged photos)",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Only households that do NOT own a pucca house (all-weather dwelling) anywhere in India qualify. Priority follows the SECC/Awaas+ permanent wait list — Gram Sabha verification is mandatory.",
  },
  {
    code: "PMAYU",
    name: "PM Awas Yojana – Urban 2.0",
    department: "Ministry of Housing & Urban Affairs",
    description:
      "Affordable housing for urban families belonging to Economically Weaker Section, Low and Middle income groups, through central assistance on home loans or direct construction support.",
    benefits: "Interest subsidy up to ₹1.80 lakh on home loans, or central assistance up to ₹2.50 lakh for eligible EWS households.",
    howToApply:
      "Apply online at the PMAY-U portal or through your urban local body with income proof and property details.",
    documents: "Aadhaar card, Income certificate, Residence proof, Bank details",
    categories: "housing,finance",
    minAge: 21,
    maxAge: null,
    genders: null,
    occupations: null,
    maxIncome: 900000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmay-urban.gov.in",
    applicationProcess:
      "1. Register on the PMAY-U 2.0 survey portal (pmaymis.gov.in)\n2. Fill the household survey form with income and property details\n3. Choose a vertical (BLC / AHP / ISSR / ARHC / PPP)\n4. Urban local body verifies the claim\n5. Subsidy/assistance is credited or adjusted with the lender",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "EWS/LIG/MIG income bands apply (EWS up to ₹3 lakh household income under PMAY-U 2.0). The family must not own a pucca house anywhere in India. Women ownership/co-ownership is encouraged for EWS.",
  },
  {
    code: "SSY",
    name: "Sukanya Samriddhi Yojana",
    department: "Ministry of Finance",
    description:
      "Small savings scheme for the girl child with one of the highest fixed interest rates, to build a corpus for her education and marriage.",
    benefits: "High interest (around 8.2% p.a.), tax deduction under 80C, partial withdrawal for education, maturity after 21 years.",
    howToApply:
      "Open an account in the girl's name at any post office or authorised bank with her birth certificate; minimum ₹250 per year.",
    documents: "Girl's birth certificate, Parent's ID and address proof, Passport photo",
    categories: "education,finance,children",
    minAge: null,
    maxAge: 10,
    genders: "female",
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://www.indiapost.gov.in/vas/Pages/ Sukanya-Samriddhi-Account.aspx",
    applicationProcess:
      "1. Visit any post office or authorised bank branch with the girl's birth certificate\n2. Fill the SSA-1 account opening form (parent/guardian as operator)\n3. Deposit the initial amount (minimum ₹250)\n4. Continue yearly deposits for 15 years; account matures after 21 years",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Account can be opened for a girl below 10 years of age by her natural or legal guardian. Maximum two accounts per family (exception: third child in case of twin/triplet births).",
  },
  {
    code: "MUDRA",
    name: "PM MUDRA Yojana",
    department: "Ministry of Finance",
    description:
      "Collateral-free loans for small and micro enterprises, from tiny street businesses to growing shops, without the need for security.",
    benefits: "Loans up to ₹20 lakh under Shishu / Kishore / Tarun categories at bank-linked interest rates, no collateral.",
    howToApply:
      "Apply at any bank, NBFC or MFI with your business plan; fill the MUDRA application form and get the loan disbursed to your account.",
    documents: "Aadhaar card, Business plan, Bank statement, Quotation of machinery/goods",
    categories: "business,finance,employment",
    minAge: 18,
    maxAge: 65,
    genders: null,
    occupations: "business-owner,self-employed,worker,unemployed,homemaker",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://www.mudra.org.in",
    applicationProcess:
      "1. Prepare a simple business plan and cost estimates\n2. Approach any bank, NBFC or MFI branch\n3. Fill the MUDRA loan application form with your business details\n4. The lender appraises and sanctions under Shishu (up to ₹50k), Kishore (₹50k–5L) or Tarun (₹5L–20L)\n5. Loan is disbursed to your business account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "For non-corporate, non-farm small/micro enterprises only. The applicant should not be a defaulter to any bank and must meet the lender's credit appraisal norms.",
  },
  {
    code: "IGNOAPS",
    name: "Indira Gandhi National Old Age Pension",
    department: "Ministry of Rural Development",
    description:
      "Monthly pension for senior citizens living below the poverty line, credited directly to their bank or post office account.",
    benefits: "₹200/month (age 60–79) or ₹500/month (age 80+), plus state top-ups where applicable.",
    howToApply:
      "Apply at your block / municipal office or through the state pension portal with age and BPL proof.",
    documents: "Age proof (Voter ID/Birth certificate), BPL or ration card, Bank passbook",
    categories: "senior,finance",
    minAge: 60,
    maxAge: null,
    genders: null,
    occupations: null,
    maxIncome: 120000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://nsap.nic.in",
    applicationProcess:
      "1. Collect the application form from the block/municipal office or state portal\n2. Attach age proof, BPL proof and bank details\n3. Submit to the Block Development Officer / municipal officer\n4. Sanctioning authority verifies and approves\n5. Pension is credited monthly via DBT",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Applicant must be living below the poverty line (BPL) as per state BPL list norms. Central assistance is ₹200 (60–79) / ₹500 (80+); states add their own top-up, so the total differs by state.",
  },
  {
    code: "IGNWPS",
    name: "Indira Gandhi National Widow Pension",
    department: "Ministry of Rural Development",
    description:
      "Monthly pension for BPL widows to provide a basic income floor after the loss of the earning spouse.",
    benefits: "₹300/month central assistance plus state top-ups, direct benefit transfer to bank account.",
    howToApply:
      "Apply at the block office with the husband's death certificate and BPL proof; pension starts after state verification.",
    documents: "Husband's death certificate, BPL card, Age proof, Bank passbook",
    categories: "women,senior,finance",
    minAge: 40,
    maxAge: 79,
    genders: "female",
    occupations: null,
    maxIncome: 120000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://nsap.nic.in",
    applicationProcess:
      "1. Obtain the husband's death certificate from the municipal/panchayat office\n2. Fill the IGNOAPS/IGNWPS form at the block office\n3. Attach BPL proof, age proof and bank details\n4. Verification by the sanctioning authority\n5. Monthly pension via DBT after approval",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "BPL widow aged 40–79. Central assistance ₹300/month; state governments may add top-ups. Some states relax the age bar — check your state's NSAP rules.",
  },
  {
    code: "PMMVY",
    name: "PM Matru Vandana Yojana",
    department: "Ministry of Women & Child Development",
    description:
      "Maternity benefit programme compensating women for wage loss during pregnancy, to support healthy institutional delivery and the child's first feeding.",
    benefits: "₹5,000 in instalments for the first live birth, paid to the mother's Aadhaar-linked bank account.",
    howToApply:
      "Register at the nearest Anganwadi centre with your MCP card; ASHA/ANM staff help complete the instalment claims.",
    documents: "Aadhaar card, MCP (health) card, Bank passbook",
    categories: "women,health,children",
    minAge: 19,
    maxAge: null,
    genders: "female",
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmmvy.wcd.gov.in",
    applicationProcess:
      "1. Register at the nearest Anganwadi centre or through the PMMVY portal/app within pregnancy or soon after delivery\n2. Submit Form 1-A with the MCP card and Aadhaar\n3. First instalment on registration + at least one ANC check-up\n4. Second instalment after child birth registration and immunisation\n5. Amount goes to the mother's Aadhaar-linked bank account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Pregnant women & lactating mothers for the first living child (and second child if the mother is DBT-registered). Women in government service are NOT eligible. Registration cut-off applies (270 days from LMP for the first instalment).",
  },
  {
    code: "NMMSS",
    name: "National Means-cum-Merit Scholarship",
    department: "Ministry of Education",
    description:
      "Scholarship to stop bright students from economically weaker families from dropping out after class 8, covering classes 9 to 12.",
    benefits: "₹12,000 per year scholarship for up to 4 years (classes 9–12).",
    howToApply:
      "Apply through the National Scholarship Portal (NSP) with income certificate and previous class marks; school verifies online.",
    documents: "Previous marksheet, Income certificate, Bonafide certificate, Bank passbook",
    categories: "education",
    minAge: 12,
    maxAge: 20,
    genders: null,
    occupations: "student",
    maxIncome: 350000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://scholarships.gov.in",
    applicationProcess:
      "1. Register on the National Scholarship Portal (scholarships.gov.in)\n2. Fill the NMMSS application with income and marksheet details\n3. School verifies the application online\n4. District and state nodal officers approve\n5. Scholarship is credited to the student's bank account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Student must have scored at least 55% in class 8 (relaxable by 5% for SC/ST/disability) and be enrolled in classes 9–12 in a government or government-aided school (not residential schools like NVS/KVS/JNV). Family income from all sources must be ≤ ₹3.5 lakh/year.",
  },
  {
    code: "PMS-SC",
    name: "Post Matric Scholarship for SC Students",
    department: "Ministry of Social Justice & Empowerment",
    description:
      "Financial support for Scheduled Caste students pursuing post-matriculation courses so that cost never forces them out of education.",
    benefits: "Full tuition reimbursement, maintenance allowance up to ₹13,500/year and book grant.",
    howToApply:
      "Apply on the National Scholarship Portal with caste and income certificates; institution and state verify the claim.",
    documents: "Caste certificate, Income certificate, Admission proof, Previous marksheets",
    categories: "education",
    minAge: 15,
    maxAge: 35,
    genders: null,
    occupations: "student",
    maxIncome: 250000,
    socialCategories: "sc",
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://scholarships.gov.in",
    applicationProcess:
      "1. Register on the National Scholarship Portal\n2. Fill the Post-Matric SC application with caste, income and admission details\n3. Institution verifies online\n4. State nodal officer sanctions\n5. Tuition and maintenance amounts are credited to the student's account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "SC students studying in recognised post-matriculation courses after class 10. Family income ceiling ₹2.5 lakh/year. Scholarship is not given for the same course level twice.",
  },
  {
    code: "STANDUP",
    name: "Stand-Up India",
    department: "Ministry of Finance",
    description:
      "Bank loans for greenfield enterprises set up by Scheduled Caste, Scheduled Tribe and women entrepreneurs in manufacturing, services or trading.",
    benefits: "Loans from ₹10 lakh to ₹1 crore with margin money support and handholding assistance.",
    howToApply:
      "Apply on the Stand-Up India portal with your business plan; the portal routes you to the nearest bank branch.",
    documents: "Caste certificate (if applicable), Business plan, ID & address proof, Bank details",
    categories: "business,finance,employment,women",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: "business-owner,self-employed,unemployed,homemaker,worker",
    maxIncome: null,
    socialCategories: "sc,st",
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://www.standupmitra.in",
    applicationProcess:
      "1. Register on the Stand-Up India portal (standupmitra.in)\n2. Complete the business plan with cost and margin details\n3. Get handholding support from the portal's SPOC/agency if needed\n4. Portal routes the application to a chosen bank branch\n5. Bank appraises and sanctions the composite loan",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "SC/ST or woman entrepreneurs aged 18+, setting up a NEW (greenfield) enterprise in manufacturing, services or trading. In case of non-individual enterprises, 51%+ shareholding must be held by SC/ST/women promoters.",
  },
  {
    code: "APY",
    name: "Atal Pension Yojana",
    department: "Ministry of Finance (PFRDA)",
    description:
      "Guaranteed pension scheme for workers in the unorganised sector: contribute small amounts now, receive a fixed ₹1,000–5,000 monthly pension after 60.",
    benefits: "Guaranteed pension of ₹1,000 to ₹5,000/month after age 60; pension continues to spouse after death.",
    howToApply:
      "Open an APY account at any bank or post office with your savings account and Aadhaar; contributions auto-debit monthly.",
    documents: "Savings account, Aadhaar card, Nominee details",
    categories: "finance,employment,senior",
    minAge: 18,
    maxAge: 40,
    genders: null,
    occupations: "worker,self-employed,homemaker,unemployed",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://npskr-nsdl.com/INSP/  ",
    applicationProcess:
      "1. Visit your bank or post office where you hold a savings account\n2. Fill the APY registration form with pension amount choice and nominee\n3. Ensure Aadhaar is linked to the account\n4. Monthly auto-debit begins from the linked account\n5. Pension is guaranteed from age 60",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Any Indian citizen aged 18–40 with a savings bank account. Government co-contribution (50% of your contribution or ₹1,000/year, whichever lower) applies only to accounts opened as per scheme rules — income-tax payers are NOT eligible for the co-contribution.",
  },
  {
    code: "PMFBP",
    name: "PM Fasal Bima Yojana",
    department: "Ministry of Agriculture & Farmers Welfare",
    description:
      "Crop insurance that shields farmers against losses from drought, floods, pests and disease, at a heavily subsidised premium.",
    benefits: "Full sum-insured claim payout; farmer pays only 2% premium for food crops (1.5% for oilseeds/horticulture).",
    howToApply:
      "Enrol through your bank, CSC or the PMFBY portal before the crop season cut-off with land and crop details.",
    documents: "Land record, Sowing certificate, Bank passbook, Aadhaar card",
    categories: "agriculture",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: "farmer",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: 0.5,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmfby.gov.in",
    applicationProcess:
      "1. Enrol via your bank, CSC, or the PMFBY portal before the seasonal cut-off\n2. Enter land record (Khatauni) and crop/sowing details\n3. Pay the farmer premium share (2% food crops / 1.5% oilseeds/horticulture / 5% commercial)\n4. Sum insured is based on the notified crop and area\n5. Claims are settled after joint loss assessment for notified perils",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "All farmers, including sharecroppers and tenant farmers, growing notified crops in notified areas are eligible. Voluntary for loanee and non-loanee farmers alike since 2020 revamp.",
  },
  {
    code: "UJJWALA",
    name: "PM Ujjwala Yojana",
    department: "Ministry of Petroleum & Natural Gas",
    description:
      "Free LPG gas connection for women from poor households to replace smoky chulha cooking with clean fuel.",
    benefits: "Free LPG connection, first refill and stove; EMI options for the next refills.",
    howToApply:
      "Apply at your nearest LPG distributor or on the PMUY portal with your ration card and Aadhaar.",
    documents: "Aadhaar card (woman), Ration/BPL card, Bank passbook, Passport photo",
    categories: "women,health",
    minAge: 18,
    maxAge: null,
    genders: "female",
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmuy.gov.in",
    applicationProcess:
      "1. Check eligibility (adult woman of a poor household — SECC list or identified categories)\n2. Apply at the nearest LPG distributor or on the PMUY portal\n3. Submit Aadhaar, ration/BPL card and bank details\n4. Connection + first refill + stove released free of cost\n5. Subsequent refills can be taken on EMI/loan options",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Adult woman (18+) with no LPG connection in the household, from SECC-identified poor households or excluded categories (SC/ST/PMAY/Antyodaya/beneficiary of similar schemes).",
  },
  {
    code: "PMSYM",
    name: "PM Shram Yogi Maandhan",
    department: "Ministry of Labour & Employment",
    description:
      "Voluntary pension for unorganised workers (street vendors, domestic workers, gig workers): you contribute half, the government pays the other half.",
    benefits: "₹3,000/month pension after 60; equal government contribution to your account during working years.",
    howToApply:
      "Enrol at a CSC with your savings account, Aadhaar and income self-declaration (₹15,000/month income cap).",
    documents: "Aadhaar card, Savings account, Mobile number",
    categories: "employment,finance,senior",
    minAge: 18,
    maxAge: 40,
    genders: null,
    occupations: "worker",
    maxIncome: 180000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://maandhan.in",
    applicationProcess:
      "1. Visit a CSC or the maandhan.in portal\n2. Enter Aadhaar, savings account and mobile details\n3. Self-declare monthly income ≤ ₹15,000\n4. Choose the pension slab; monthly auto-debit starts\n5. Government matches 50% of your contribution until age 60",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Unorganised sector workers aged 18–40 with monthly income up to ₹15,000 (₹1.8 lakh/year). Must NOT be covered under EPF/ESIC/NPS or be an income-tax payer.",
  },
  {
    code: "PMINTERNSHIP",
    name: "PM Internship Scheme",
    department: "Ministry of Corporate Affairs",
    description:
      "Paid internships in India's top 500 companies for young graduates to gain real work experience and a monthly stipend.",
    benefits: "₹5,000/month stipend for 12 months + ₹6,000 one-time grant, plus real industry experience.",
    howToApply:
      "Apply on the PM Internship portal with your educational details; companies allot internships based on your profile.",
    documents: "Aadhaar card, Educational certificates, Bank passbook",
    categories: "employment,education",
    minAge: 21,
    maxAge: 24,
    genders: null,
    occupations: "student,unemployed",
    maxIncome: 800000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pminternship.mca.gov.in",
    applicationProcess:
      "1. Register on the PM Internship portal with Aadhaar-linked details\n2. Complete the profile with education and preference\n3. Apply to listed internship openings\n4. Shortlisting and allotment by companies\n5. Internship of 12 months with monthly stipend",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Age 21–24, not employed full-time and not in full-time education. Family income must be under ₹8 lakh/year (excluding family members' income if employed in government). Candidates from IIT/IIM/IISER/NLUs and top-100 NIRF colleges are NOT eligible.",
  },
  {
    code: "VISHWAKARMA",
    name: "PM Vishwakarma",
    department: "Ministry of MSME",
    description:
      "Support for traditional artisans and craftspeople — carpenters, tailors, blacksmiths, cobblers and 18 more trades — with skill training and loans.",
    benefits: "₹15,000 toolkit e-voucher, 5-day training with ₹500/day stipend, and collateral-free loan up to ₹3 lakh at 5% interest.",
    howToApply:
      "Register at a CSC with your trade details; verification is done by the district committee.",
    documents: "Aadhaar card, Ration card, Bank passbook, Trade self-declaration",
    categories: "business,employment",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: "self-employed,worker",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmvishwakarma.gov.in",
    applicationProcess:
      "1. Enrol at a CSC with Aadhaar, bank and trade details\n2. Verification by the Gram Panchayat / district committee\n3. Basic + advanced skill training (5 days + 15 days) with stipend\n4. ₹15,000 toolkit e-incentive after training\n5. Apply for the collateral-free loan (₹1L first tranche, ₹2L second) at 5%",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Traditional artisans/craftspeople aged 18+ working hands-on in one of the 18 notified family-based trades. Only one member per family. Government employees and income-tax payers are NOT eligible.",
  },
  {
    code: "NSAP-DIV",
    verificationRequired: true,
    name: "Scholarship for Students with Disabilities",
    department: "Ministry of Social Justice & Empowerment",
    description:
      "Financial assistance for students with benchmark disabilities (40% or more) studying in recognised institutions, plus assistive device support.",
    benefits: "Monthly scholarship up to ₹4,000, book grant, and reader/escort allowance for visually impaired students.",
    howToApply:
      "Apply on the National Scholarship Portal with disability certificate and course proof.",
    documents: "Disability certificate (UDID), Admission proof, Income certificate, Bank passbook",
    categories: "education,health",
    minAge: 5,
    maxAge: 40,
    genders: null,
    occupations: "student",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: true,
    governmentLevel: "Central",
    officialWebsite: "https://scholarships.gov.in",
    applicationProcess:
      "1. Register on the National Scholarship Portal with UDID details\n2. Fill the scholarship for PwD students form\n3. Institution verifies enrolment\n4. State/UT nodal officer sanctions\n5. Scholarship credited to the student's account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Benchmark disability (40% or more, certified) and enrolled in a recognised course. Income ceiling per the scheme guidelines; the disability certificate/UDID is mandatory at verification.",
  },
  {
    code: "PMAY-SURVEY",
    verificationRequired: true,
    name: "PM Awas Yojana – Gramin (Awaas+ list)",
    department: "Ministry of Rural Development",
    description:
      "Survey-based enrollment window for rural households left out of earlier PMAY-G lists, with verification through Gram Sabha.",
    benefits: "Same PMAY-G assistance: ₹1.20 lakh (plains) / ₹1.30 lakh (hilly) construction support.",
    howToApply: "Contact your Gram Panchayat during the survey window; entries are verified in the Gram Sabha.",
    documents: "Aadhaar card, Bank passbook, Job card, Address proof",
    categories: "housing",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmayg.nic.in",
    applicationProcess:
      "1. Wait for the Awaas+ survey announcement in your Gram Panchayat\n2. Provide household details to the surveyor\n3. Gram Sabha verifies the entries\n4. Sanctioned households join the permanent wait list\n5. Assistance released at construction milestones",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes: "Rural households without a pucca house, missed in the SECC/Awaas+ lists. Gram Sabha verification is final.",
  },
  {
    code: "MP-LADLI",
    verificationRequired: true,
    name: "Mukhyamantri Ladli Behna Yojana (MP)",
    department: "Government of Madhya Pradesh",
    description:
      "State monthly income support for women of Madhya Pradesh to improve their financial autonomy and household decision-making.",
    benefits: "₹1,250 per month direct benefit transfer to the woman's bank account.",
    howToApply:
      "Register on the MP Ladli Behna portal with Samagra ID, Aadhaar and bank details.",
    documents: "Samagra ID, Aadhaar card, Bank passbook, Domicile proof",
    categories: "women,finance",
    minAge: 21,
    maxAge: 60,
    genders: "female",
    occupations: null,
    maxIncome: 300000,
    socialCategories: null,
    states: "Madhya Pradesh",
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "State",
    officialWebsite: "https://cmladlibahna.mp.gov.in",
    applicationProcess:
      "1. Keep your Samagra ID, Aadhaar and bank passbook ready\n2. Register on the cmladlibahna.mp.gov.in portal or CSC\n3. Complete e-KYC and self-declaration of income\n4. District-level verification\n5. Monthly DBT of ₹1,250 to the registered account",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Women aged 21–60 domiciled in Madhya Pradesh, family income ≤ ₹3 lakh/year (excluding some categories), not an income-tax payer. Beneficiaries of certain other pension schemes may be excluded.",
  },
  {
    code: "TN-MAGALIR",
    verificationRequired: true,
    name: "Kalaignar Magalir Urimai Thogai (TN)",
    department: "Government of Tamil Nadu",
    description:
      "Tamil Nadu's basic income rights programme providing monthly financial assistance to eligible women heads of family.",
    benefits: "₹1,000 per month credited to the woman's bank account.",
    howToApply:
      "Apply through your village/city welfare assistant with ration card, income declaration and bank details.",
    documents: "Ration card, Income declaration, Bank passbook, Aadhaar card",
    categories: "women,finance",
    minAge: 21,
    maxAge: null,
    genders: "female",
    occupations: "homemaker,worker,unemployed,self-employed",
    maxIncome: 250000,
    socialCategories: null,
    states: "Tamil Nadu",
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "State",
    officialWebsite: "https://www.tn.gov.in",
    applicationProcess:
      "1. Get the application form from your village/city welfare assistant\n2. Attach ration card, income declaration and bank details\n3. Verification by the revenue/welfare committee\n4. Eligibility list published for objections\n5. ₹1,000/month credited after approval",
    lastVerifiedAt: "2026-11-20",
    eligibilityNotes:
      "Woman head of family in the TN ration card, family income ≤ ₹2.5 lakh/year. Exclusions apply (income-tax payers, certain luxury-asset/government-job households — government employees' families are excluded per state rules).",
  },
];

// Rotating "newly launched" schemes used by the live notification demo.
export const NEW_SCHEME_POOL: SchemeSeed[] = [
  {
    code: "NATIONAL-DIVYANG",
    name: "PM Disha – Divyang Self-Employment Support",
    department: "Ministry of Social Justice & Empowerment",
    description:
      "Newly announced interest-free seed capital and toolkits for persons with disabilities starting their own small business.",
    benefits: "Up to ₹1 lakh interest-free seed capital + trade toolkit + 3-month business mentoring.",
    howToApply: "Register on the scheme portal with your UDID and business idea; district committee approves.",
    documents: "UDID card, Business plan, Bank passbook",
    categories: "business,employment,health",
    minAge: 18,
    maxAge: 55,
    genders: null,
    occupations: null,
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: true,
    governmentLevel: "Central",
    officialWebsite: "https://www.india.gov.in",
    applicationProcess:
      "1. Register with UDID and business idea on the portal\n2. District committee screens applications\n3. Seed capital and toolkit released after approval",
    lastVerifiedAt: "2026-11-20",
  },
  {
    code: "KISAN-SOLAR",
    name: "PM-KUSUM Solar Pump Component-C",
    department: "Ministry of New & Renewable Energy",
    description:
      "Newly expanded subsidy for individual farmers to install standalone solar agriculture pumps, cutting diesel costs for irrigation.",
    benefits: "60% subsidy on solar pump cost + 30% bank loan; farmer pays only ~10% upfront.",
    howToApply: "Apply through your state renewable energy nodal agency with land record and electricity connection proof.",
    documents: "Land record, Aadhaar card, Bank passbook",
    categories: "agriculture,finance",
    minAge: 18,
    maxAge: null,
    genders: null,
    occupations: "farmer",
    maxIncome: null,
    socialCategories: null,
    states: null,
    minLandAcres: 0.5,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://pmkusum.mnre.gov.in",
    applicationProcess:
      "1. Apply via the state renewable-energy nodal agency portal\n2. Submit land record and electricity connection proof\n3. Vendor installs after sanction\n4. Subsidy + loan adjusted; farmer pays ~10%",
    lastVerifiedAt: "2026-11-20",
  },
  {
    code: "YUVA-STARTUP",
    name: "PM Yuva Seed Fund for First-Time Founders",
    department: "Ministry of Skill Development & Entrepreneurship",
    description:
      "Newly launched seed funding window for young first-time entrepreneurs from low-income households to launch service startups.",
    benefits: "₹2 lakh seed grant (no equity) + 6-month incubation + GST registration support.",
    howToApply: "Apply on the Yuva portal with your startup pitch; district incubation centre screens applications.",
    documents: "Aadhaar card, Pitch deck, Income certificate, Bank passbook",
    categories: "business,employment,finance",
    minAge: 18,
    maxAge: 30,
    genders: null,
    occupations: null,
    maxIncome: 300000,
    socialCategories: null,
    states: null,
    minLandAcres: null,
    requiresDisability: false,
    governmentLevel: "Central",
    officialWebsite: "https://www.startupindia.gov.in",
    applicationProcess:
      "1. Apply on the Yuva portal with the startup pitch\n2. District incubation centre screens applications\n3. 6-month incubation with mentoring\n4. ₹2 lakh seed grant after milestone review",
    lastVerifiedAt: "2026-11-20",
  },
];
