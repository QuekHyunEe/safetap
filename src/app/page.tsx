'use client';

import React from 'react';
import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans flex flex-col justify-between py-12 px-4 sm:px-6 lg:px-8">
      
      {/* Navbar Branding */}
      <header className="max-w-4xl mx-auto w-full flex items-center justify-between border-b border-slate-900 pb-5">
        <span className="bg-indigo-600 text-white font-extrabold px-3.5 py-1.5 rounded-2xl shadow-lg border border-indigo-400 text-base">
          SafeTap
        </span>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link href="/login" className="text-slate-400 hover:text-white transition">
            Log In
          </Link>
          <Link href="/register" className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-xl transition text-white">
            Register Family
          </Link>
        </div>
      </header>

      {/* Main Core Showcase */}
      <main className="max-w-4xl mx-auto w-full flex-1 flex flex-col items-center justify-center text-center gap-8 py-10">
        
        {/* SafeTap Singapore Heading */}
        <div className="flex flex-col gap-3.5">
          <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest bg-indigo-950/40 border border-indigo-900/30 px-3.5 py-1 rounded-full w-fit mx-auto shadow">
            🇸🇬 Singapore Child Safety System
          </span>
          <h1 className="text-4xl sm:text-5xl font-black tracking-tight leading-tight text-white max-w-2xl">
            Real GPS Geofence Check-Ins For Your Children
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed max-w-lg mx-auto">
            SafeTap helps Singaporean parents verify that their children have safely arrived at school, tuition, or home using high-precision OneMap API geocodes and browser location checks.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 mt-2">
          <Link
            href="/register"
            className="w-48 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-500/10 flex items-center justify-center gap-2"
          >
            Create Family Portal
          </Link>
          <Link
            href="/login"
            className="w-48 py-3.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
          >
            Secure Log In
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 w-full mt-10">
          
          <div className="bg-slate-900/60 border border-slate-900 p-5 rounded-3xl text-left flex flex-col gap-2.5">
            <span className="text-2xl">🛰️</span>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">OneMap Postal Geocoder</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Parents configure safety geofences simply by entering a Singapore 6-digit postal code. Verified coordinates are loaded instantly.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-900 p-5 rounded-3xl text-left flex flex-col gap-2.5">
            <span className="text-2xl">⚠️</span>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Bluffing Protection</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Coordinates are validated server-side using the Haversine formula. Bluff attempts deduct points and trigger parental alarms.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-900 p-5 rounded-3xl text-left flex flex-col gap-2.5">
            <span className="text-2xl">🎁</span>
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Gamified Habits</h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Children earn points, build consecutive streaks, and request locked rewards that parents can approve directly on their dashboard.
            </p>
          </div>

        </div>

      </main>

      {/* Footer System Branding */}
      <footer className="max-w-4xl mx-auto w-full text-center border-t border-slate-900 pt-5">
        <p className="text-[10px] text-slate-500 leading-relaxed">
          SafeTap child safety geocoding systems. Built with Next.js, Supabase RLS, OneMap Singapore, and Mapbox GL.
        </p>
      </footer>

    </div>
  );
}
