import React, { useEffect, useRef } from 'react';
import { createChart } from 'lightweight-charts';
export default function MonitorChart({ candles, supports = [], resistances = [] }){
  const ref = useRef();
  useEffect(()=>{
    if(!ref.current) return;
    ref.current.innerHTML = '';
    const chart = createChart(ref.current, { width: ref.current.clientWidth, height: 360, layout: { backgroundColor: '#ffffff' } });
    const candleSeries = chart.addCandlestickSeries();
    const data = candles.map(c => ({ time: c.time, open: c.open, high: c.high, low: c.low, close: c.close }));
    candleSeries.setData(data);
    supports.forEach(s => chart.createPriceLine({ price: s, color: 'green', lineWidth: 1, lineStyle: 0, axisLabelVisible: true, title: '支撑' }));
    resistances.forEach(r => chart.createPriceLine({ price: r, color: 'red', lineWidth: 1, lineStyle: 0, axisLabelVisible: true, title: '压力' }));
    const handleResize = () => chart.applyOptions({ width: ref.current.clientWidth });
    window.addEventListener('resize', handleResize);
    return ()=> { window.removeEventListener('resize', handleResize); chart.remove(); };
  }, [candles, supports, resistances]);
  return <div ref={ref} style={{ width: '100%' }} />;
}
