import cron from 'node-cron';
import { logger } from '../utils/logger.js';
import { syncStockList, syncIndexes } from '../services/sync.js';
export function initScheduler(){
  // Daily 07:00 Asia/Shanghai stock list + indexes; quotes-on-demand otherwise
  cron.schedule('0 7 * * *', async()=>{ try{ logger.info('Scheduled stock list sync'); await syncStockList(true); await syncIndexes(); }catch(e:any){ logger.error(`Scheduled sync failed: ${e.message}`); } });
  logger.info('Scheduler initialized (daily 07:00 stock-list sync)');
}
