'use client';

import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AlertOctagon, Car, Wallet, AlertTriangle } from 'lucide-react';

interface Props {
  bufferBalance: number;
}

export default function OutflowManager({ bufferBalance }: Props) {
  const [year, setYear] = useState<1 | 2>(1); // 1 = Năm 1, 2 = Năm 2 & 3

  const data = [
    { name: 'Nợ Ô tô (Cố định)', value: 7000000, color: 'var(--accent-red)' },
    { name: 'Xăng xe đi lại', value: 2000000, color: 'var(--accent-cyan)' },
    { name: 'Tiêu vặt cá nhân', value: 2000000, color: 'var(--accent-gold)' },
    { name: 'Phụ vợ (2 bé)', value: 2000000, color: '#ec4899' }, // Pink
    { name: 'Dự phòng nuôi xe', value: 1000000, color: 'var(--text-secondary)' },
  ];

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(v);

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '30px', border: '1px dashed var(--accent-cyan)', marginTop: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Wallet size={28} color="var(--accent-cyan)" /> Quy Tắc Xả Van 14 Triệu
          </h2>
          <p className="text-secondary" style={{ marginTop: '5px' }}>Được trích xuất tự động mỗi tháng từ Hồ Chứa bất chấp thu nhập.</p>
        </div>
        
        {bufferBalance < 14000000 && (
          <div className="pulse-danger" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 15px', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid var(--accent-red)', borderRadius: '8px', color: 'var(--accent-red)', fontWeight: 700 }}>
            <AlertOctagon size={20} /> Mất Thanh Khoản! Số dư &lt; 14Tr
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '30px' }}>
        
        {/* Biểu đồ Donut */}
        <div style={{ height: '300px', position: 'relative' }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={70}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                formatter={(value: any) => `${formatMoney(value)} đ`}
                contentStyle={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', borderRadius: '8px', color: '#fff' }}
              />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>14Tr</div>
            <div className="text-secondary" style={{ fontSize: '0.8rem' }}>/ tháng</div>
          </div>
        </div>

        {/* Breakdown chi tiết */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', justifyContent: 'center' }}>
          
          <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px', borderLeft: '4px solid var(--accent-red)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Car size={18} color="var(--accent-red)" /> Quỹ Trả Nợ Ô tô
              </div>
              <div style={{ fontWeight: 800 }}>7.000.000 đ</div>
            </div>
            
            <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
              <button 
                className={`btn ${year === 1 ? 'btn-primary' : ''}`} 
                style={year === 2 ? { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '4px 10px', fontSize: '0.8rem' } : { padding: '4px 10px', fontSize: '0.8rem' }}
                onClick={() => setYear(1)}
              >
                Năm 1
              </button>
              <button 
                className={`btn ${year === 2 ? 'btn-primary' : ''}`}
                style={year === 1 ? { background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-secondary)', padding: '4px 10px', fontSize: '0.8rem' } : { padding: '4px 10px', fontSize: '0.8rem' }}
                onClick={() => setYear(2)}
              >
                Năm 2 & 3
              </button>
            </div>

            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              {year === 1 ? (
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>Nộp ngân hàng: <strong style={{ color: 'var(--text-primary)' }}>5.104.167 đ</strong></li>
                  <li>Tích lũy chờ đập cuối năm: <strong style={{ color: 'var(--text-primary)' }}>1.895.833 đ</strong></li>
                </ul>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '20px' }}>
                  <li>Nộp thẳng ngân hàng (Gốc + Lãi 7.5%): <strong style={{ color: 'var(--text-primary)' }}>7.000.000 đ</strong></li>
                </ul>
              )}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px', borderLeft: '4px solid var(--accent-cyan)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div style={{ fontWeight: 700 }}>Sinh Hoạt Gia Đình</div>
              <div style={{ fontWeight: 800 }}>7.000.000 đ</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{width:8,height:8,background:'var(--accent-cyan)',borderRadius:'50%'}}></div>Xăng xe: 2M</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{width:8,height:8,background:'var(--accent-gold)',borderRadius:'50%'}}></div>Tiêu vặt: 2M</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{width:8,height:8,background:'#ec4899',borderRadius:'50%'}}></div>Phụ vợ (2 bé): 2M</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{width:8,height:8,background:'var(--text-secondary)',borderRadius:'50%'}}></div>Nuôi xe: 1M</div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              <AlertTriangle size={14} color="var(--accent-gold)" /> Chuyển sang Tab <strong>🛡️ Ngân Sách</strong> để track tiến độ tiêu dùng 4 khoản này.
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
