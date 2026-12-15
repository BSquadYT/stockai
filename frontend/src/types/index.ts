export interface Exchange { id: string; code: string; name: string; nameCn: string; currency?: string }
export interface Market { id: string; code: string; name: string; nameCn: string }
export interface Stock {
  id: string; code: string; symbol: string; nameCn: string; nameEn?: string | null; nameShort?: string | null;
  industry?: string | null; status?: string; headquarters?: string | null; website?: string | null;
  description?: string | null; businessScope?: string | null; mainProducts?: string | null;
  listingDate?: string | null; marketCap?: number | null; peRatio?: number | null; pbRatio?: number | null;
  eps?: number | null; bps?: number | null; roe?: number | null; roa?: number | null; debtToEquity?: number | null;
  grossMargin?: number | null; netMargin?: number | null; revenueGrowthYoY?: number | null; profitGrowthYoY?: number | null;
  latestPrice?: number | null; latestChangePct?: number | null; latestAmount?: number | null; latestVolume?: string | null;
  floatShares?: string | null; totalShares?: string | null; dataQuality?: string; lastDataUpdate?: string | null; dataSource?: string;
  exchange?: Exchange; market?: Market;
}
export interface Financial { id: string; reportType: string; fiscalYear: number; fiscalPeriod: number; reportDate: string; revenue?: number | null; netProfitParent?: number | null; netProfit?: number | null; eps?: number | null; roe?: number | null; roa?: number | null; grossMargin?: number | null; netMargin?: number | null; debtToEquity?: number | null; currentRatio?: number | null; operatingCashFlow?: number | null; freeCashFlow?: number | null; revenueGrowthYoY?: number | null; netProfitGrowthYoY?: number | null; totalAssets?: number | null; totalEquity?: number | null }
export interface NewsItem { id: string; title: string; summary?: string | null; url: string; publishedAt: string; category?: string; source?: { nameCn?: string; name?: string }; stockLinks?: { stock: Stock }[] }
export interface MarketIndex { id: string; code: string; name: string; nameCn: string; lastValue?: number | null; change?: number | null; changePct?: number | null; amount?: number | null; timestamp?: string | null; exchange?: Exchange }
export interface Bar { date: string; open: number; high: number; low: number; close: number; volume: number; amount?: number; changePct?: number; change?: number; ma5?: number; ma20?: number; ma50?: number; ma200?: number; rsi14?: number; macdHist?: number }
export interface QuantResult {
  overallScore?: number; growthScore?: number; financialHealthScore?: number; valuationScore?: number; momentumScore?: number; riskScore?: number; confidence?: number;
  factors: string[]; risks: string[]; methodology: string; dataPeriod?: string;
  components?: { key: string; label: string; score: number; weight: number; formula: string }[];
  stats?: Record<string, any> | null;
}
export interface TopOpportunity { stock: Stock; overallScore: number; growthScore?: number; financialHealthScore?: number; valuationScore?: number; momentumScore?: number; riskScore?: number; confidence?: number; factors: string[]; risks: string[]; revenueGrowthYoY?: number | null; profitGrowthYoY?: number | null; barsCount?: number; hasFinancials?: boolean }
