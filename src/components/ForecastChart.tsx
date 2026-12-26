"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, Info } from "lucide-react";

// Data from 2026 forecast analysis
const forecastData = [
  { month: "Tháng 8", min: 14000000, base: 18000000, max: 20000000 },
  { month: "Tháng 9", min: 14500000, base: 15000000, max: 15500000 },
  { month: "Tháng 10", min: 17000000, base: 18000000, max: 19000000 },
  { month: "Tháng 11", min: 22000000, base: 24000000, max: 25000000 },
  { month: "Tháng 12", min: 40000000, base: 45000000, max: 50000000 },
  { month: "Tháng 1 (2027)", min: 50000000, base: 70000000, max: 90000000 } // Q1 Explosion
];

export default function ForecastChart() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      <div className="glass-card" style={{ padding: 'clamp(15px, 4vw, 32px)', display: 'flex', flexDirection: 'column', gap: '24px', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '12px', background: 'rgba(229, 126, 61, 0.1)', borderRadius: '12px', color: 'var(--accent-gold)' }}>
            <TrendingUp size={28} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Dự Báo Cuối Năm 2026</h2>
        </div>
        
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Dự báo dựa trên chu kỳ thưởng ATĐ, quyết toán và Lễ Tết ngành Điện.</p>

        <div style={{ width: '100%', height: '250px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorMax" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2ecc71" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#2ecc71" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorBase" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--text-primary)" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="var(--text-primary)" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis 
                tick={{ fontSize: 12 }} 
                axisLine={false} 
                tickLine={false} 
                tickFormatter={(value) => `${value / 1000000}Tr`}
              />
              <Tooltip 
                formatter={(value: any) => new Intl.NumberFormat('vi-VN').format(Number(value)) + ' đ'}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Area type="monotone" dataKey="max" name="Kịch bản Tốt" stroke="#2ecc71" fillOpacity={1} fill="url(#colorMax)" />
              <Area type="monotone" dataKey="base" name="Kỳ vọng (Cơ sở)" stroke="var(--text-primary)" fillOpacity={1} fill="url(#colorBase)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
