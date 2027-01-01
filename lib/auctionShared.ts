export const AUCTION_ROUNDS = 5;
export const AUCTION_SEED = 200_000_000;
export const AUCTION_BIDS = [50_000_000, 80_000_000, 100_000_000, 150_000_000] as const;

export interface AuctionBlind {
  round: number;
  token: string;
  categoryKey: string;
  categoryName: string;
  rank: number;
  mentionLabel: string;
  blogPercent: number;
  editionLabel: string;
  weekStart: string;
  categoryUrl: string;
}

export interface AuctionReveal {
  round: number;
  brandId: string;
  brandName: string;
  categoryKey: string;
  categoryName: string;
  rank: number;
  startupWon: number;
  exitRate: number;
  closed: number;
  nameChanged: number;
  paybackMonths: number | null;
  bid: number;
  valueWon: number;
  pnl: number;
  brandUrl: string;
  categoryUrl: string;
  editionLabel: string;
}
