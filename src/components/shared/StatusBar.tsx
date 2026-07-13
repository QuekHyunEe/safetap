'use client';

import React, { useState, useEffect } from 'react';
import { Wifi, Signal, Battery } from 'lucide-react';

export function StatusBar() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes();
      const minutesStr = minutes < 10 ? '0' + minutes : minutes;
      setTime(`${hours}:${minutesStr}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000 * 30); // update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="w-full h-11 px-6 pt-3 flex items-center justify-between bg-slate-950 text-slate-100 text-xs font-semibold select-none z-40 pointer-events-none">
      {/* Clock */}
      <span className="tracking-tight text-[13px]">{time || '12:00'}</span>

      {/* Right Icons: Cellular Signal, Wifi, Battery */}
      <div className="flex items-center gap-1.5 opacity-90">
        <Signal className="w-3.5 h-3.5" strokeWidth={2.5} />
        <Wifi className="w-3.5 h-3.5" strokeWidth={2.5} />
        <div className="flex items-center gap-0.5">
          <span className="text-[10px] mr-0.5 font-bold">85%</span>
          <Battery className="w-4 h-4 rotate-0" strokeWidth={2.5} />
        </div>
      </div>
    </div>
  );
}
