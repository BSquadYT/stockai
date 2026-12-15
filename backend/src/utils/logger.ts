type Level='debug'|'info'|'warn'|'error'|'http';
const fmt=(level:Level,args:any[])=>{ const msg=args.map(a=>typeof a==='string'?a:JSON.stringify(a)).join(' '); console[level==='error'?'error':level==='warn'?'warn':'log'](`[${new Date().toISOString()}] ${level.toUpperCase()} ${msg}`); };
export const logger={ debug:(...a:any[])=>fmt('debug',a), info:(...a:any[])=>fmt('info',a), warn:(...a:any[])=>fmt('warn',a), error:(...a:any[])=>fmt('error',a), http:(...a:any[])=>fmt('http',a) };
export const createChildLogger=(_c:any)=>logger;
