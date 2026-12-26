// cricketEconomy.ts — Vij Cricket Board treasury ledger, Vijtech sponsorship, merch, upkeep, prizes & Vij Bank loans
import type { BoardTreasuryState, LedgerEntry } from './cricketEconomyTypes';

export const INITIAL_BOARD_BALANCE = 25000;
export const VIJTECH_SPONSOR_PER_MATCH = 400;
export const FACILITY_UPKEEP_PER_MATCH = 180;
export const MERCH_PER_ATTENDEE = 8;
export const MATCH_PRIZE_WINNER = 300;
export const LOAN_BLOCK_AMOUNT = 5000;
export const DAILY_LOAN_INTEREST_RATE = 0.008;

export function createEmptyTreasury(): BoardTreasuryState {
  return {
    balance: INITIAL_BOARD_BALANCE, vijBankDebt: 0,
    ticketRevenue: 0, merchRevenue: 0, sponsorRevenue: 0,
    prizePaid: 0, salariesPaid: 0, upkeepPaid: 0, interestPaid: 0,
    ledger: [], nextLedgerId: 1,
  };
}

export function postTreasuryTx(
  t: BoardTreasuryState,
  dayIndex: number,
  kind: LedgerEntry['kind'],
  amount: number,
  note: string,
): void {
  if (amount === 0) return;
  const rounded = Math.round(amount);
  t.balance += rounded;
  if (kind === 'ticket') t.ticketRevenue += rounded;
  else if (kind === 'merch') t.merchRevenue += rounded;
  else if (kind === 'sponsor') t.sponsorRevenue += rounded;
  else if (kind === 'prize') t.prizePaid += Math.abs(rounded);
  else if (kind === 'salary') t.salariesPaid += Math.abs(rounded);
  else if (kind === 'upkeep') t.upkeepPaid += Math.abs(rounded);
  else if (kind === 'interest') t.interestPaid += Math.abs(rounded);

  t.ledger.unshift({ id: t.nextLedgerId++, dayIndex, kind, amount: rounded, balanceAfter: t.balance, note });
  if (t.ledger.length > 160) t.ledger.pop();

  // Auto-draw Vij Bank credit line if the Board runs into negative balance
  if (t.balance < 0 && kind !== 'loan_draw') {
    const draw = Math.max(LOAN_BLOCK_AMOUNT, Math.ceil(Math.abs(t.balance) / 1000) * 1000);
    t.vijBankDebt += draw;
    t.balance += draw;
    t.ledger.unshift({ id: t.nextLedgerId++, dayIndex, kind: 'loan_draw', amount: draw, balanceAfter: t.balance, note: 'Vij Bank emergency credit line' });
  }
}

export function settleMatchFinances(
  t: BoardTreasuryState,
  dayIndex: number,
  matchId: string,
  attendance: number,
  totalSalaries: number,
  hasWinner: boolean,
  isCupFinal: boolean,
): number {
  const merch = Math.round(attendance * MERCH_PER_ATTENDEE);
  postTreasuryTx(t, dayIndex, 'merch', merch, `Merch sales (${attendance} fans) · ${matchId}`);
  postTreasuryTx(t, dayIndex, 'sponsor', VIJTECH_SPONSOR_PER_MATCH, `Vijtech match sponsorship · ${matchId}`);
  postTreasuryTx(t, dayIndex, 'salary', -totalSalaries, `Match-day player & staff payroll · ${matchId}`);
  postTreasuryTx(t, dayIndex, 'upkeep', -FACILITY_UPKEEP_PER_MATCH, `Stadium & turf upkeep · ${matchId}`);
  if (hasWinner) {
    const prize = isCupFinal ? MATCH_PRIZE_WINNER * 3 : MATCH_PRIZE_WINNER;
    postTreasuryTx(t, dayIndex, 'prize', -prize, `${isCupFinal ? 'Season Cup' : 'Match'} prize payout · ${matchId}`);
  }
  return merch;
}

export function applyDailyBankDebtService(t: BoardTreasuryState, dayIndex: number): void {
  if (t.vijBankDebt <= 0) return;
  const interest = Math.max(1, Math.round(t.vijBankDebt * DAILY_LOAN_INTEREST_RATE));
  postTreasuryTx(t, dayIndex, 'interest', -interest, 'Vij Bank daily loan interest');
  if (t.balance > 8000) {
    const repay = Math.min(t.vijBankDebt, t.balance - 6000, 2000);
    if (repay > 0) {
      t.vijBankDebt -= repay;
      postTreasuryTx(t, dayIndex, 'loan_repay', -repay, 'Vij Bank automatic debt repayment');
    }
  }
}

/** Verifies exact ledger integrity: starting cash + inflows + loan draws - outflows = current balance. */
export function auditBoardTreasury(t: BoardTreasuryState): { ok: boolean; expectedBalance: number; actualBalance: number } {
  const expected = INITIAL_BOARD_BALANCE
    + t.ticketRevenue + t.merchRevenue + t.sponsorRevenue + t.vijBankDebt
    - t.prizePaid - t.salariesPaid - t.upkeepPaid - t.interestPaid;
  return { ok: expected === t.balance, expectedBalance: expected, actualBalance: t.balance };
}
