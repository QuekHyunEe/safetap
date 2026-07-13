import React from 'react';

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-950 p-0 md:p-6 overflow-hidden select-none">
      {/* Outer Device Frame (hidden on small mobile screens, centered on desktop) */}
      <div className="relative w-full h-screen md:h-[844px] md:w-[390px] md:max-w-[390px] md:rounded-[44px] md:border-[10px] md:border-slate-900 bg-slate-950 flex flex-col shadow-[0_25px_60px_-15px_rgba(0,0,0,0.8)] md:shadow-purple-950/20 overflow-hidden">
        {/* Simulated Camera Notch / Dynamic Island (desktop only) */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-6 bg-slate-900 rounded-full hidden md:flex items-center justify-between px-4 z-50 pointer-events-none">
          <div className="w-2.5 h-2.5 rounded-full bg-slate-800"></div>
          <div className="w-4 h-1.5 rounded-full bg-slate-800"></div>
        </div>

        {/* Dynamic Mobile Viewport Screen */}
        <div className="flex flex-col flex-1 h-full w-full relative overflow-hidden bg-slate-950">
          {children}
        </div>
      </div>
    </div>
  );
}
