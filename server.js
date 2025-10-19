// 智能币安雷达 Pro - 后端（预览）
const express = require('express');
const fetch = require('node-fetch');
const cors = require('cors');
const { open } = require('sqlite');
const sqlite3 = require('sqlite3');
const webpush = require('web-push');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const axios = require('axios');
dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json());
const PORT = process.env.PORT || 5000;

(async ()=>{
  const db = await open({ filename: './data/signals.db', driver: sqlite3.Database });
  await db.exec('CREATE TABLE IF NOT EXISTS signals (id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT, score INTEGER, recommendation TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
  await db.exec('CREATE TABLE IF NOT EXISTS holdings (id INTEGER PRIMARY KEY AUTOINCREMENT, symbol TEXT, amount REAL, avg_price REAL, note TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
})();

if(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY){
  webpush.setVapidDetails('mailto:you@example.com', process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
}
const subscriptions = [];

app.post('/api/subscribe', (req,res)=>{ subscriptions.push(req.body); res.json({ok:true}); });

async function getKlines(symbol='BTCUSDT', interval='1m', limit=200){
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const r = await fetch(url);
  if(!r.ok) throw new Error('binance error '+r.status);
  const data = await r.json();
  return data.map(k=>({open:parseFloat(k[1]),high:parseFloat(k[2]),low:parseFloat(k[3]),close:parseFloat(k[4]),volume:parseFloat(k[5]), time: k[0]}));
}

function ema(values, period){ if(values.length<period) return null; const k=2/(period+1); let e=values[0]; for(let i=1;i<values.length;i++) e=values[i]*k+e*(1-k); return e; }
function rsiCalc(values, period=14){ if(values.length<period+1) return null; let gains=0,losses=0; for(let i=values.length-period;i<values.length;i++){ const d=values[i]-values[i-1]; if(d>0) gains+=d; else losses-=d; } const avgG=gains/period, avgL=(losses/period)||1; const rs=avgG/avgL; return 100-(100/(1+rs)); }
function scoreFrom(emaFast, emaSlow, rsi, vol, avgVol){ let score=50; if(emaFast&&emaSlow) score+=(emaFast>emaSlow)?20:-20; if(rsi!==null){ if(rsi<30) score+=15; else if(rsi>70) score-=15; else if(rsi>50) score+=5; } if(avgVol && vol>avgVol*1.5) score+=8; score=Math.max(0,Math.min(100,Math.round(score))); return score; }
function recFrom(s){ if(s>=80) return '强烈买入'; if(s>=60) return '买入'; if(s>=40) return '观望'; return '撤离'; }

app.get('/api/signal', async (req,res)=>{ try{ const symbol=(req.query.symbol||'BTCUSDT').toUpperCase(); const klines=await getKlines(symbol,'1m',200); const closes=klines.map(k=>k.close); const emaFast=ema(closes.slice(-50),12); const emaSlow=ema(closes.slice(-200),26); const rsi=rsiCalc(closes,14); const vol=klines.length?klines[klines.length-1].volume:0; const avgVol=klines.slice(-20).reduce((s,k)=>s+k.volume,0)/Math.min(20,klines.length); const score=scoreFrom(emaFast,emaSlow,rsi,vol,avgVol); const rec=recFrom(score); const db=await open({ filename:'./data/signals.db', driver:sqlite3.Database }); await db.run('INSERT INTO signals (symbol, score, recommendation) VALUES (?,?,?)',[symbol,score,rec]); if(score>=80 && subscriptions.length){ const payload=JSON.stringify({ title:`${symbol} ${rec}`, body:`Score ${score}` }); subscriptions.forEach(s=>webpush.sendNotification(s,payload).catch(e=>console.error('push err',e&&e.body))); } res.json({ symbol, score, recommendation:rec, emaFast, emaSlow, rsi, klines: klines.slice(-100) }); }catch(e){ console.error(e); res.status(500).json({ error:e.message }); } });

app.get('/api/holdings', async (req,res)=>{ const db=await open({ filename:'./data/signals.db', driver:sqlite3.Database }); const rows=await db.all('SELECT * FROM holdings ORDER BY id DESC'); res.json(rows); });
app.post('/api/holdings', async (req,res)=>{ const { symbol, amount, avg_price, note }=req.body; const db=await open({ filename:'./data/signals.db', driver:sqlite3.Database }); await db.run('INSERT INTO holdings (symbol, amount, avg_price, note) VALUES (?,?,?,?)',[symbol,amount,avg_price,note||'']); res.json({ok:true}); });

app.post('/api/telegram/send', async (req,res)=>{ const text=req.body.text||''; const token=process.env.TELEGRAM_BOT_TOKEN; const chatId=process.env.TELEGRAM_CHAT_ID; if(!token||!chatId) return res.status(400).json({ok:false,error:'telegram 未配置'}); try{ const url=`https://api.telegram.org/bot${token}/sendMessage`; await axios.post(url,{ chat_id: chatId, text, parse_mode:'Markdown' }); res.json({ok:true}); }catch(e){ console.error('tg err',e); res.status(500).json({ok:false,error:e.message}); } });

app.listen(PORT, ()=>console.log('智能币安雷达 Pro 后端运行于',PORT));
