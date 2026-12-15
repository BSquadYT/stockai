// Configuration
export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '4000', 10),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  
  // Database
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  
  // API Keys (server-side only)
  tushareToken: process.env.TUSHARE_TOKEN || '',
  alphaVantageKey: process.env.ALPHA_VANTAGE_KEY || '',
  finnhubKey: process.env.FINNHUB_KEY || '',
  twelveDataKey: process.env.TWELVE_DATA_KEY || '',
  eastmoneyKey: process.env.EASTMONEY_KEY || '',
  sinaKey: process.env.SINA_KEY || '',
  
  // News APIs
  newsApiKey: process.env.NEWS_API_KEY || '',
  gnewsKey: process.env.GNEWS_KEY || '',
  
  // AI
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  
  // Scheduler
  syncSchedule: process.env.SYNC_SCHEDULE || '0 */6 * * *', // Every 6 hours
  quoteUpdateSchedule: process.env.QUOTE_UPDATE_SCHEDULE || '*/5 * * * *', // Every 5 mins during market hours
  
  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 minutes
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
  
  // Cache
  cacheTtlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '300', 10), // 5 minutes
  
  // Pagination
  defaultPageSize: 20,
  maxPageSize: 100,
  
  // Data Quality Thresholds
  minDataQualityScore: 0.6,
  
  // Feature Flags
  enableAiAnalysis: process.env.ENABLE_AI_ANALYSIS === 'true',
  enableGrowthEstimation: process.env.ENABLE_GROWTH_ESTIMATION === 'true',
  enableRealtimeQuotes: process.env.ENABLE_REALTIME_QUOTES === 'true',
  
  // WebSocket
  wsHeartbeatInterval: 30000,
};