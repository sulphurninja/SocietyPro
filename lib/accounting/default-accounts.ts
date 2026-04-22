export type SeedAccount = {
  code: string;
  nameEn: string;
  nameMr: string;
  type: "Asset" | "Liability" | "Income" | "Expense" | "Equity";
  group: "BalanceSheet" | "ProfitLoss";
  isSystem?: boolean;
};

/**
 * Default chart of accounts seeded for every society.
 * Categories mirror the line items in traditional Marathi society P&L statements
 * (see scanned reference forms).
 */
export const DEFAULT_ACCOUNTS: SeedAccount[] = [
  // ---------- Assets ----------
  { code: "1001", nameEn: "Cash in Hand", nameMr: "रोख हाती", type: "Asset", group: "BalanceSheet", isSystem: true },
  { code: "1002", nameEn: "Bank Account", nameMr: "बँक खाते", type: "Asset", group: "BalanceSheet", isSystem: true },
  { code: "1010", nameEn: "Member Dues Receivable", nameMr: "सभासदांकडून येणे", type: "Asset", group: "BalanceSheet", isSystem: true },
  { code: "1050", nameEn: "Fixed Deposits", nameMr: "मुदत ठेव", type: "Asset", group: "BalanceSheet" },
  { code: "1060", nameEn: "Furniture & Fittings", nameMr: "फर्निचर", type: "Asset", group: "BalanceSheet" },

  // ---------- Liabilities ----------
  { code: "2001", nameEn: "Advance from Members", nameMr: "सभासदांकडून आगाऊ रक्कम", type: "Liability", group: "BalanceSheet" },
  { code: "2010", nameEn: "Security Deposit", nameMr: "अनामत रक्कम", type: "Liability", group: "BalanceSheet" },
  { code: "2050", nameEn: "Sundry Payables", nameMr: "किरकोळ देणी", type: "Liability", group: "BalanceSheet" },

  // ---------- Equity ----------
  { code: "3001", nameEn: "Share Capital", nameMr: "भाग भांडवल", type: "Equity", group: "BalanceSheet", isSystem: true },
  { code: "3010", nameEn: "Reserves & Surplus", nameMr: "राखीव निधी", type: "Equity", group: "BalanceSheet" },
  { code: "3020", nameEn: "Retained Earnings", nameMr: "जमा नफा/तोटा", type: "Equity", group: "BalanceSheet", isSystem: true },

  // ---------- Income ----------
  { code: "4001", nameEn: "Maintenance Collection", nameMr: "सभासद वर्गणी जमा", type: "Income", group: "ProfitLoss", isSystem: true },
  { code: "4002", nameEn: "Late Payment Charges", nameMr: "विलंब शुल्क", type: "Income", group: "ProfitLoss" },
  { code: "4003", nameEn: "Interest Received", nameMr: "व्याज जमा", type: "Income", group: "ProfitLoss" },
  { code: "4010", nameEn: "Other Income", nameMr: "इतर जमा", type: "Income", group: "ProfitLoss" },

  // ---------- Expenses (derived from the scanned P&L statement) ----------
  { code: "5001", nameEn: "MSEB Electricity Bill", nameMr: "म.स.ई.बी वीज बील भरणा", type: "Expense", group: "ProfitLoss" },
  { code: "5002", nameEn: "Housekeeping Expenses", nameMr: "साफसफाई खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5003", nameEn: "Drainage Cleaning", nameMr: "ड्रेनेज साफसफाई खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5004", nameEn: "Tank Cleaning", nameMr: "हौद साफसफाई खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5005", nameEn: "Plumbing Expenses", nameMr: "प्लंबिंग खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5006", nameEn: "Audit Fees", nameMr: "लेखापरीक्षण शुल्क फी भरणा", type: "Expense", group: "ProfitLoss" },
  { code: "5007", nameEn: "Record Writing Charges", nameMr: "रेकॉर्ड लिखाण खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5008", nameEn: "Miscellaneous Expenses", nameMr: "किरकोळ खर्च", type: "Expense", group: "ProfitLoss" },
  { code: "5009", nameEn: "Printing & Xerox", nameMr: "टायपींग व झेरॉक्स खर्च", type: "Expense", group: "ProfitLoss" },
  { code: "5010", nameEn: "Drainage Cover Purchase", nameMr: "ड्रेनेज झापे खरेदी", type: "Expense", group: "ProfitLoss" },
  { code: "5011", nameEn: "Borewell Repairs", nameMr: "बोअर दुरुस्ती खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5012", nameEn: "CCTV Purchase", nameMr: "सी सी टी व्ही खरेदी", type: "Expense", group: "ProfitLoss" },
  { code: "5013", nameEn: "Motor Repairs", nameMr: "मोटर दुरुस्ती खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5014", nameEn: "Electrical Repairs", nameMr: "इलेक्ट्रीकल दुरुस्ती खर्च अदा", type: "Expense", group: "ProfitLoss" },
  { code: "5015", nameEn: "Security Wages", nameMr: "सुरक्षा पगार", type: "Expense", group: "ProfitLoss" },
  { code: "5016", nameEn: "Staff Salary", nameMr: "कर्मचारी पगार", type: "Expense", group: "ProfitLoss" },
  { code: "5017", nameEn: "Stationery", nameMr: "स्टेशनरी", type: "Expense", group: "ProfitLoss" },
  { code: "5018", nameEn: "Bank Charges", nameMr: "बँक शुल्क", type: "Expense", group: "ProfitLoss" },
];

/** Canonical system codes used for auto-posting. Never rename. */
export const SYSTEM_CODES = {
  cash: "1001",
  bank: "1002",
  receivable: "1010",
  shareCapital: "3001",
  retainedEarnings: "3020",
  maintenanceIncome: "4001",
} as const;
