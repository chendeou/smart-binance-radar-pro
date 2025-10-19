import React, { useEffect, useState } from 'react';
export default function Holdings(){
  const [list, setList] = useState([]);
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [amount, setAmount] = useState('');
  const [avg, setAvg] = useState('');
  async function load(){ const r = await fetch('/api/holdings'); setList(await r.json()); }
  async function add(){ await fetch('/api/holdings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({symbol,amount:parseFloat(amount),avg_price:parseFloat(avg)})}); setSymbol(''); setAmount(''); setAvg(''); load(); }
  useEffect(()=>{ load(); }, []);
  return (<div>
    <h2>持仓监控</h2>
    <div>
      <input placeholder='代币 (例如 BTCUSDT)' value={symbol} onChange={e=>setSymbol(e.target.value.toUpperCase())} />
      <input placeholder='数量' value={amount} onChange={e=>setAmount(e.target.value)} />
      <input placeholder='平均价' value={avg} onChange={e=>setAvg(e.target.value)} />
      <button onClick={add}>添加持仓</button>
    </div>
    <ul>{list.map(h=>(<li key={h.id}>{h.symbol} — {h.amount} @ {h.avg_price}</li>))}</ul>
  </div>);
}
