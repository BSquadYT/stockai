# StockAI 3.0 — 中国股票市场研究与分析平台

面向沪深北交易所、科创板、创业板上市公司,以及港股/美股中概股(覆盖见下方限制)的中文股票研究平台。暗色金融终端风格 UI,内置透明可审计的量化引擎,数据来自公开行情接口(Eastmoney / 新浪),无任何硬编码价格或财务数据。

## 技术栈

- **后端**: Node.js + Express + TypeScript, Prisma + SQLite, Socket.IO, node-cron, 端口 `4000`
- **前端**: React 18 + Vite + TypeScript + Tailwind CSS + Chart.js + zustand, 端口 `3000`(通过 Vite proxy 转发 `/api`、`/ws` 到后端)

## 快速开始

```powershell
# 1. 后端
cd backend
npm install
Copy-Item .env.example .env   # 或手动创建,内容见下
npx prisma generate
npx prisma db push
npm run build
node dist/index.js            # 或开发模式: npm run dev

# 2. 前端(新开一个终端)
cd frontend
npm install
npm run dev                   # http://localhost:3000
```

`.env` 内容:

```
DATABASE_URL="file:./dev.db"
PORT=4000
```

首次启动后,在公司页点击「同步数据」,或调用 API 触发全量同步:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:4000/api/sync/stocks -ContentType 'application/json' -Body '{}'
```

## 功能

- **AI Dashboard**: 主要指数、AI 分析中心、Top Opportunities(量化机会排行)、个股排行、行业表现。前后端数值校验,无数据时明确显示不可用,不编造。
- **搜索与公司页**: 按代码/名称搜索;维基百科式公司档案(简介、行业、上市地、官网、总股本等来自 Eastmoney F10)。**每家公司页底部都带「ESTIMATE GROWTH」按钮**,点击后用线性回归+趋势+波动率给出熊/中/牛三情景增长估计与置信度(<30 根K线显示数据不足)。
- **交互价格图表(主图,强制)**: 区间 1D/1W/1M/3M/6M/1Y/5Y/ALL,主图含收盘价、MA20、MA50,成交量副图,悬停提示含 RSI。
- **量化引擎**(`backend/src/services/quant.ts`): SMA/EMA、RSI、MACD、Bollinger、最大回撤、支撑阻力;Growth/Health/Valuation/Momentum/Risk/Overall 六维评分(公式透明,缺失项重归一化并降低置信度);无未来函数回测(含交易成本与免责声明)。
- **新闻**: Eastmoney 关键词新闻,关联个股;新闻情绪不覆盖基本面差的结论。
- **自选股**: 本地持久化(zustand + localStorage),增删同步。

## 数据来源与覆盖现状

- 股票列表/基础行情: 新浪 Market Center `hs_a`(5,583 只 A 股)——Eastmoney clist 在本机网络下常被重置,故新浪优先。
- K线: 新浪(≤1023 根,约4年)优先,Eastmoney push2his 回退/深历史补充。已回填市值 Top 100 共 85,027 根;其余个股在打开公司页时按需同步。
- 财务报表: Eastmoney datacenter,Top 100 已同步(2,318 条),其余按需。
- 公司档案: Eastmoney F10,Top 100 已同步,其余打开页面时懒同步。
- 指数: 上证/深成/创业板等 7 个指数历史已入库;恒生/恒生科技实时值上游返回异常,该两项为已知缺口。
- **港股与美股中概股尚未导入**(HK 实时接口 secid 需修正),是已知未完成项,不是已完成项。

## 检查命令

```powershell
# 后端
cd backend; npm run lint; npx tsc --noEmit; npx jest src/services/quant.test.ts --runInBand
# 前端
cd frontend; npm run lint; npx tsc --noEmit; npm run build
```

## 免责声明

本平台仅供研究与学习,不构成投资建议。量化评分、回测与增长估计基于历史数据的统计模型,不代表未来表现,不保证收益。
