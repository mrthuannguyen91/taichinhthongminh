'use client';

import { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from 'recharts';

export default function CarLoanProjection() {
  const INITIAL_DEBT = 490000000;
  
  // States cho biến số đập tiền từ Hồ Chứa
  const [injectionY1, setInjectionY1] = useState(140000000);
  const [injectionY2, setInjectionY2] = useState(120000000);

  const simulationData = useMemo(() => {
    let debt = INITIAL_DEBT;
    let data = [];
    
    // NĂM 1 (Tháng 1-12)
    for (let m = 1; m <= 12; m++) {
      debt -= 5104167; // Trừ thẳng 100% vào gốc vì ưu đãi 0%
      data.push({ month: m, debt: Math.max(0, debt), label: `Tháng ${m}` });
    }
    
    // TẤT TOÁN NĂM 1 (Phạt 5%)
    let p1 = injectionY1 / 1.05;
    debt -= p1;
    data.push({ month: 12.1, debt: Math.max(0, debt), label: `Tất toán Năm 1` });
    
    // NĂM 2 (Tháng 13-24)
    for (let m = 13; m <= 24; m++) {
      if (debt <= 0) {
        data.push({ month: m, debt: 0, label: `Tháng ${m}` });
        continue;
      }
      let interest = debt * (0.075 / 12);
      let principal = 7000000 - interest;
      debt -= principal;
      data.push({ month: m, debt: Math.max(0, debt), label: `Tháng ${m}` });
    }

    // TẤT TOÁN NĂM 2 (Phạt 0%)
    let p2 = injectionY2;
    debt -= p2;
    data.push({ month: 24.1, debt: Math.max(0, debt), label: `Tất toán Năm 2` });

    // NĂM 3 (Tháng 25-36)
    for (let m = 25; m <= 36; m++) {
      if (debt <= 0) {
        data.push({ month: m, debt: 0, label: `Tháng ${m}` });
        continue;
      }
      let interest = debt * (0.075 / 12);
      let principal = 7000000 - interest;
      debt -= principal;
      data.push({ month: m, debt: Math.max(0, debt), label: `Tháng ${m}` });
    }

    return { data, finalDebt: debt };
  }, [injectionY1, injectionY2]);

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(Math.round(v));

  const remainingAtEnd = simulationData.finalDebt;
  const isClear = remainingAtEnd <= 0;

  return (
    <div className="glass-card" style={{ padding: '30px', marginTop: '40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Giả Lập Lộ Trình Tất Toán 36 Tháng
          </h2>
          <p className="text-secondary">Master Blueprint: Áp dụng lãi suất 0% N1 và 7.5% đảo nợ N2, N3.</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Dư nợ gốc (Cố định mô phỏng)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-red)' }}>{formatMoney(INITIAL_DEBT)} đ</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px', marginBottom: '30px' }}>
        
        {/* Slider Năm 1 */}
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', borderLeft: '4px solid var(--accent-cyan)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Đập Hồ Chứa (Cuối Năm 1)</span>
            <span style={{ fontWeight: 800, color: 'var(--accent-cyan)' }}>{formatMoney(injectionY1)} đ</span>
          </div>
          <input 
            type="range" 
            min="0" max="250000000" step="5000000" 
            value={injectionY1} 
            onChange={e => setInjectionY1(parseInt(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent-cyan)' }}
          />
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '10px' }}>
            Phạt 5%. Thực giảm gốc: <span style={{color: 'var(--text-green)'}}>{formatMoney(injectionY1 / 1.05)} đ</span>
          </div>
        </div>

        {/* Slider Năm 2 */}
        <div style={{ padding: '20px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', borderLeft: '4px solid var(--accent-gold)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>Đập Hồ Chứa (Cuối Năm 2)</span>
            <span style={{ fontWeight: 800, color: 'var(--accent-gold)' }}>{formatMoney(injectionY2)} đ</span>
          </div>
          <input 
            type="range" 
            min="0" max="250000000" step="5000000" 
            value={injectionY2} 
            onChange={e => setInjectionY2(parseInt(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--accent-gold)' }}
          />
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '10px' }}>
            Ưu đãi tất toán không phí phạt (0%).
          </div>
        </div>

      </div>

      {/* Kết quả Tháng 36 */}
      <div style={{ 
        padding: '20px', 
        borderRadius: '12px', 
        marginBottom: '30px',
        background: isClear ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
        border: `1px solid ${isClear ? 'var(--accent-green)' : 'var(--accent-red)'}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <div>
          <div style={{ fontSize: '1.2rem', fontWeight: 800, color: isClear ? 'var(--text-green)' : 'var(--text-red)' }}>
            {isClear ? '🎉 TẤT TOÁN THÀNH CÔNG TẠI THÁNG 36' : '⚠️ CHƯA ĐỦ ĐỂ XÓA NỢ'}
          </div>
          <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '5px' }}>
            {isClear 
              ? `Anh sẽ dư ra khoảng ${formatMoney(Math.abs(remainingAtEnd))} VNĐ tiền nhàn rỗi sau khi đóng chốt.` 
              : `Vẫn còn hụt mất ${formatMoney(remainingAtEnd)} VNĐ vào tháng 36.`}
          </div>
        </div>
        <div style={{ fontSize: '2.5rem', fontWeight: 900, color: isClear ? 'var(--accent-green)' : 'var(--accent-red)' }}>
          {isClear ? 'DONE' : `-${formatMoney(remainingAtEnd)} đ`}
        </div>
      </div>

      {/* Chart */}
      <div style={{ height: '400px', width: '100%' }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={simulationData.data} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
            <defs>
              <linearGradient id="colorDebt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent-red)" stopOpacity={0.8}/>
                <stop offset="95%" stopColor="var(--accent-red)" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" opacity={0.2} vertical={false} />
            <XAxis dataKey="label" tick={{fill: 'var(--text-secondary)', fontSize: 12}} minTickGap={30} />
            <YAxis tickFormatter={(val) => `${val/1000000}M`} tick={{fill: 'var(--text-secondary)'}} />
            <Tooltip 
              formatter={(value: any) => `${formatMoney(value)} VNĐ`} 
              labelStyle={{color: 'var(--text-primary)', fontWeight: 'bold'}}
              contentStyle={{ borderRadius: '12px', background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}
            />
            <ReferenceLine x="Sau đập N1" stroke="var(--accent-cyan)" strokeDasharray="3 3" label={{ position: 'top', value: 'Tất toán N1', fill: 'var(--accent-cyan)' }} />
            <ReferenceLine x="Sau đập N2" stroke="var(--accent-gold)" strokeDasharray="3 3" label={{ position: 'top', value: 'Tất toán N2', fill: 'var(--accent-gold)' }} />
            <Area type="monotone" dataKey="debt" stroke="var(--accent-red)" strokeWidth={3} fillOpacity={1} fill="url(#colorDebt)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

    </div>
  );
}
