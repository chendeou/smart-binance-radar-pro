import React, { useState, useEffect } from 'react';
import Chart from './MonitorChart.jsx';
export default function Monitor(){
  const [symbol, setSymbol] = useState('BTCUSDT');
  const [signal, setSignal] = useState(null);
  const [candles, setCandles] = useState([]);
  const [supports, setSupports] = useState([]);
  const [resistances, setResistances] = useState([]);

  async function fetchSignal(){
    const r = await fetch(`/api/signal?symbol=${symbol}`);
    const j = await r.json();
    setSignal(j);
    if(j.klines){
      const mapped = j.klines.map(k=>({ time: new Date(k.time).toISOString().slice(0,19).replace('T',' '), open: k.open, high: k.high, low: k.low, close: k.close }));
      setCandles(mapped);
      const lows = j.klines.map(x=>x.low).slice(-20);
      const highs = j.klines.map(x=>x.high).slice(-20);
      setSupports([Math.min(...lows)]);
      setResistances([Math.max(...highs)]);
    }
  }

  useEffect(()=>{ fetchSignal(); }, []);

  return (<div>
    <h2>监控面板</h2>
    <div>
      <input value={symbol} onChange={e=>setSymbol(e.target.value.toUpperCase())} />
      <button onClick={fetchSignal}>获取信号</button>
    </div>
    {signal && (<div style={{marginTop:10}}>
      <div>代币：{signal.symbol}</div>
      <div>评分：{signal.score}</div>
      <div>建议：{signal.recommendation}</div>
      <div>RSI：{signal.rsi && signal.rsi.toFixed(2)}</div>
    </div>)}
    <div style={{marginTop:12}}>
      <Chart candles={candles} supports={supports} resistances={resistances} />
    </div>
  </div>);
}
