import mongoose from "mongoose";
import { Account, type IAccount } from "@/lib/models/account";
import { Voucher } from "@/lib/models/voucher";

export interface AccountBalance {
  accountId: string;
  code: string;
  nameEn: string;
  nameMr: string;
  type: IAccount["type"];
  group: IAccount["group"];
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}

async function aggregateLines(
  societyId: mongoose.Types.ObjectId,
  dateFilter: Record<string, unknown>
) {
  return Voucher.aggregate<{ _id: mongoose.Types.ObjectId; debit: number; credit: number }>([
    { $match: { societyId, ...dateFilter } },
    { $unwind: "$lines" },
    {
      $group: {
        _id: "$lines.accountId",
        debit: { $sum: "$lines.debit" },
        credit: { $sum: "$lines.credit" },
      },
    },
  ]);
}

/**
 * Compute balances for every account in the society over a period.
 * Opening = activity before `from` + account opening balance.
 * Period = activity between from..to (inclusive).
 * Closing = opening + period, netted to one side.
 */
export async function computeTrialBalance(params: {
  societyId: string | mongoose.Types.ObjectId;
  from: Date;
  to: Date;
}): Promise<AccountBalance[]> {
  const societyId =
    typeof params.societyId === "string"
      ? new mongoose.Types.ObjectId(params.societyId)
      : params.societyId;

  const accounts = await Account.find({ societyId, isActive: true }).sort({ code: 1 });

  const [opening, period] = await Promise.all([
    aggregateLines(societyId, { date: { $lt: params.from } }),
    aggregateLines(societyId, { date: { $gte: params.from, $lte: params.to } }),
  ]);

  const openMap = new Map(opening.map((r) => [String(r._id), r]));
  const periodMap = new Map(period.map((r) => [String(r._id), r]));

  const balances: AccountBalance[] = accounts.map((acc: IAccount) => {
    const id = String(acc._id);
    const o = openMap.get(id);
    const p = periodMap.get(id);

    // Apply manual opening balance
    const openSeedDebit = acc.openingBalanceSide === "debit" ? acc.openingBalance || 0 : 0;
    const openSeedCredit = acc.openingBalanceSide === "credit" ? acc.openingBalance || 0 : 0;

    const openingDebitRaw = (o?.debit || 0) + openSeedDebit;
    const openingCreditRaw = (o?.credit || 0) + openSeedCredit;
    const openingNet = openingDebitRaw - openingCreditRaw;

    const periodDebit = p?.debit || 0;
    const periodCredit = p?.credit || 0;

    const closingNet = openingNet + periodDebit - periodCredit;

    return {
      accountId: id,
      code: acc.code,
      nameEn: acc.nameEn,
      nameMr: acc.nameMr,
      type: acc.type,
      group: acc.group,
      openingDebit: openingNet > 0 ? openingNet : 0,
      openingCredit: openingNet < 0 ? -openingNet : 0,
      periodDebit,
      periodCredit,
      closingDebit: closingNet > 0 ? closingNet : 0,
      closingCredit: closingNet < 0 ? -closingNet : 0,
    };
  });

  return balances;
}

export interface ProfitLossReport {
  income: AccountBalance[];
  expenses: AccountBalance[];
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  netLoss: number;
}

export async function computeProfitLoss(params: {
  societyId: string | mongoose.Types.ObjectId;
  from: Date;
  to: Date;
}): Promise<ProfitLossReport> {
  const balances = await computeTrialBalance(params);
  const income = balances.filter((b) => b.type === "Income" && b.periodCredit + b.periodDebit > 0);
  const expenses = balances.filter(
    (b) => b.type === "Expense" && b.periodCredit + b.periodDebit > 0
  );

  // Income is naturally credit-balanced, Expense debit-balanced
  const totalIncome = income.reduce((s, a) => s + (a.periodCredit - a.periodDebit), 0);
  const totalExpense = expenses.reduce((s, a) => s + (a.periodDebit - a.periodCredit), 0);
  const net = totalIncome - totalExpense;

  return {
    income,
    expenses,
    totalIncome,
    totalExpense,
    netProfit: net > 0 ? net : 0,
    netLoss: net < 0 ? -net : 0,
  };
}

export interface BalanceSheetReport {
  assets: AccountBalance[];
  liabilities: AccountBalance[];
  equity: AccountBalance[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
}

export async function computeBalanceSheet(params: {
  societyId: string | mongoose.Types.ObjectId;
  asOf: Date;
}): Promise<BalanceSheetReport> {
  // Trial balance from beginning of time up to asOf
  const balances = await computeTrialBalance({
    societyId: params.societyId,
    from: new Date(0),
    to: params.asOf,
  });

  const assets = balances.filter((b) => b.type === "Asset");
  const liabilities = balances.filter((b) => b.type === "Liability");
  const equity = balances.filter((b) => b.type === "Equity");

  const totalAssets = assets.reduce((s, a) => s + (a.closingDebit - a.closingCredit), 0);
  const totalLiabilities = liabilities.reduce(
    (s, a) => s + (a.closingCredit - a.closingDebit),
    0
  );
  const totalEquity = equity.reduce((s, a) => s + (a.closingCredit - a.closingDebit), 0);

  return { assets, liabilities, equity, totalAssets, totalLiabilities, totalEquity };
}
