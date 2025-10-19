import React from 'react';
import Monitor from './Monitor.jsx';
import Holdings from './Holdings.jsx';
export default function App(){
  return (<div style={{fontFamily:'Arial',padding:18}}>
    <h1>智能币安雷达 Pro</h1>
    <p>实时监控、AI 建议、PWA 通知、Telegram 推送</p>
    <Monitor />
    <hr />
    <Holdings />
  </div>);
}
