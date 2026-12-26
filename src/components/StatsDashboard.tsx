'use client';

import { useState, useMemo, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts';

const COLORS = ['#184e86', '#e57e3d', '#6a2f2a', '#7ba2c2', '#cf6d31', '#246ab0', '#8ebfdf'];

export default function StatsDashboard({ transactions }: { transactions: any[] }) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number | 'ALL'>(new Date().getMonth() + 1);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const validTx = useMemo(() => {
    return transactions.filter(t => 
      t.type !== 'Chuyển khoản' && 
      t.category !== 'Điều chỉnh nhanh' &&
      t.category !== 'Tài trợ Hũ Mục Tiêu' &&
      t.category !== 'Hoàn trả'
    );
  }, [transactions]);

  const years = useMemo(() => {
    const y = new Set<number>();
    validTx.forEach(t => {
      const d = new Date(t.date);
      if (!isNaN(d.getFullYear())) y.add(d.getFullYear());
    });
    y.add(currentYear);
    return Array.from(y).sort((a, b) => b - a);
  }, [validTx, currentYear]);

  const monthlyData = useMemo(() => {
    const data = Array.from({ length: 12 }, (_, i) => ({
      name: `Tháng ${i + 1}`,
      Thu: 0,
      Chi: 0
    }));

    validTx.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === selectedYear) {
        const monthIndex = d.getMonth();
        if (t.type === 'Thu') {
          data[monthIndex].Thu += t.amount || 0;
        } else if (t.type === 'Chi') {
          data[monthIndex].Chi += t.amount || 0;
        }
      }
    });

    return data;
  }, [validTx, selectedYear]);

  const categoryData = useMemo(() => {
    const catMap: Record<string, number> = {};
    validTx.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === selectedYear) {
        if (selectedMonth === 'ALL' || d.getMonth() + 1 === selectedMonth) {
          if (t.type === 'Chi') {
            catMap[t.category] = (catMap[t.category] || 0) + (t.amount || 0);
          }
        }
      }
    });
    return Object.keys(catMap).map(k => ({ name: k, value: catMap[k] })).sort((a, b) => b.value - a.value);
  }, [validTx, selectedYear, selectedMonth]);

  const nlpTagData = useMemo(() => {
    const map: Record<string, number> = {};
    validTx.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === selectedYear) {
        if (selectedMonth === 'ALL' || d.getMonth() + 1 === selectedMonth) {
          if (t.type === 'Chi' && t.tags && Array.isArray(t.tags)) {
            t.tags.forEach((tag: string) => {
              map[tag] = (map[tag] || 0) + (t.amount || 0);
            });
          }
        }
      }
    });
    return Object.keys(map).map(k => ({ name: `#${k}`, value: map[k] })).sort((a, b) => b.value - a.value);
  }, [validTx, selectedYear, selectedMonth]);

  const nlpPayeeData = useMemo(() => {
    const map: Record<string, number> = {};
    validTx.forEach(t => {
      const d = new Date(t.date);
      if (d.getFullYear() === selectedYear) {
        if (selectedMonth === 'ALL' || d.getMonth() + 1 === selectedMonth) {
          if (t.type === 'Chi' && t.payees && Array.isArray(t.payees)) {
            t.payees.forEach((payee: string) => {
              map[payee] = (map[payee] || 0) + (t.amount || 0);
            });
          }
        }
      }
    });
    return Object.keys(map).map(k => ({ name: `@${k}`, value: map[k] })).sort((a, b) => b.value - a.value);
  }, [validTx, selectedYear, selectedMonth]);

  // If a specific month is selected, totalThu and totalChi should reflect that month.
  // Otherwise, it reflects the whole year.
  const totalThu = useMemo(() => {
    if (selectedMonth === 'ALL') return monthlyData.reduce((acc, val) => acc + val.Thu, 0);
    return monthlyData[selectedMonth - 1]?.Thu || 0;
  }, [monthlyData, selectedMonth]);

  const totalChi = useMemo(() => {
    if (selectedMonth === 'ALL') return monthlyData.reduce((acc, val) => acc + val.Chi, 0);
    return monthlyData[selectedMonth - 1]?.Chi || 0;
  }, [monthlyData, selectedMonth]);

  const filteredTransactions = useMemo(() => {
    return validTx.filter(t => {
      const d = new Date(t.date);
      if (d.getFullYear() !== selectedYear) return false;
      if (selectedMonth !== 'ALL' && d.getMonth() + 1 !== selectedMonth) return false;
      return true;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [validTx, selectedYear, selectedMonth]);

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(v);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', paddingBottom: '60px' }}>
      
      {/* Controls */}
      <div className="glass-card" style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Năm thống kê</label>
          <select className="input-field" value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value, 10))}>
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <label style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Tháng (Chi tiết)</label>
          <select className="input-field" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value === 'ALL' ? 'ALL' : parseInt(e.target.value, 10))}>
            <option value="ALL">Cả năm</option>
            {Array.from({length: 12}, (_, i) => <option key={i+1} value={i+1}>Tháng {i+1}</option>)}
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
        <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid var(--accent-green)' }}>
          <div className="text-secondary" style={{ fontWeight: 600 }}>Tổng Thu ({selectedMonth === 'ALL' ? selectedYear : `Tháng ${selectedMonth}`})</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-green)' }}>{formatMoney(totalThu)} đ</div>
        </div>
        <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid var(--accent-red)' }}>
          <div className="text-secondary" style={{ fontWeight: 600 }}>Tổng Chi ({selectedMonth === 'ALL' ? selectedYear : `Tháng ${selectedMonth}`})</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--accent-red)' }}>{formatMoney(totalChi)} đ</div>
        </div>
        <div className="glass-card" style={{ padding: '20px', borderLeft: '5px solid var(--text-primary)' }}>
          <div className="text-secondary" style={{ fontWeight: 600 }}>Tích lũy thực ({selectedMonth === 'ALL' ? selectedYear : `Tháng ${selectedMonth}`})</div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{formatMoney(totalThu - totalChi)} đ</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '30px' }}>
        
        {/* Bar Chart */}
        <div className="glass-card" style={{ padding: '25px', height: '400px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 800 }}>Biểu đồ Thu - Chi các tháng trong năm</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} vertical={false} />
              <XAxis dataKey="name" tick={{fill: 'var(--text-secondary)'}} axisLine={false} tickLine={false} />
              <YAxis 
                tickFormatter={(val) => `${val/1000000}M`} 
                tick={{fill: 'var(--text-secondary)'}} 
                axisLine={false} 
                tickLine={false} 
              />
              <Tooltip 
                formatter={(value: any) => `${formatMoney(value)} VNĐ`} 
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(24, 78, 134, 0.15)' }}
              />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
              <Bar dataKey="Thu" fill="var(--accent-green)" radius={[6, 6, 0, 0]} maxBarSize={50} />
              <Bar dataKey="Chi" fill="var(--accent-red)" radius={[6, 6, 0, 0]} maxBarSize={50} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div className="glass-card" style={{ padding: '25px', height: '400px', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 800 }}>
            Cơ cấu Chi tiêu {selectedMonth === 'ALL' ? 'cả năm' : `Tháng ${selectedMonth}`}
          </h3>
          {categoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }: any) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                  labelLine={{ stroke: 'var(--text-secondary)', strokeWidth: 1 }}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: any) => `${formatMoney(value)} VNĐ`} 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(24, 78, 134, 0.15)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>
              Chưa có dữ liệu chi tiêu trong thời gian này.
            </div>
          )}
        </div>
      </div>

      {/* NLP Tag Analytics */}
      {(nlpTagData.length > 0 || nlpPayeeData.length > 0) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '30px' }}>
          
          {nlpTagData.length > 0 && (
            <div className="glass-card" style={{ padding: '25px', height: '400px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 800 }}>
                Chi tiêu theo Hashtag AI {selectedMonth === 'ALL' ? 'cả năm' : `Tháng ${selectedMonth}`}
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={nlpTagData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} horizontal={true} vertical={false} />
                  <XAxis type="number" tickFormatter={(val) => `${val/1000}K`} tick={{fill: 'var(--text-secondary)'}} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" tick={{fill: 'var(--text-primary)', fontWeight: 600}} axisLine={false} tickLine={false} width={100} />
                  <Tooltip formatter={(value: any) => `${formatMoney(value)} VNĐ`} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(24, 78, 134, 0.15)' }} />
                  <Bar dataKey="value" fill="var(--accent-cyan)" radius={[0, 6, 6, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {nlpPayeeData.length > 0 && (
            <div className="glass-card" style={{ padding: '25px', height: '400px', display: 'flex', flexDirection: 'column' }}>
              <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 800 }}>
                Chi tiêu theo Người/Đối tượng AI {selectedMonth === 'ALL' ? 'cả năm' : `Tháng ${selectedMonth}`}
              </h3>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nlpPayeeData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }: any) => `${name} (${((percent || 0) * 100).toFixed(0)}%)`}
                    labelLine={{ stroke: 'var(--text-secondary)', strokeWidth: 1 }}
                  >
                    {nlpPayeeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => `${formatMoney(value)} VNĐ`} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 30px rgba(24, 78, 134, 0.15)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

        </div>
      )}

      {/* Detailed Transaction List */}
      <div className="glass-card" style={{ padding: '25px' }}>
        <h3 style={{ marginBottom: '20px', color: 'var(--text-primary)', fontWeight: 800 }}>
          Chi tiết Giao dịch {selectedMonth === 'ALL' ? `Năm ${selectedYear}` : `Tháng ${selectedMonth}/${selectedYear}`}
        </h3>
        
        {filteredTransactions.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                  <th style={{ padding: '15px 10px', fontWeight: 600 }}>Ngày</th>
                  <th style={{ padding: '15px 10px', fontWeight: 600 }}>Loại</th>
                  <th style={{ padding: '15px 10px', fontWeight: 600 }}>Hạng mục</th>
                  <th style={{ padding: '15px 10px', fontWeight: 600 }}>Diễn giải</th>
                  <th style={{ padding: '15px 10px', fontWeight: 600, textAlign: 'right' }}>Số tiền</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((tx, idx) => (
                  <tr key={tx.id || idx} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)' }}>
                    <td style={{ padding: '15px 10px', fontWeight: 500 }}>
                      {mounted ? new Date(tx.date).toLocaleDateString('vi-VN') : '...'}
                    </td>
                    <td style={{ padding: '15px 10px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '0.85rem',
                        fontWeight: 700,
                        background: tx.type === 'Thu' ? 'rgba(46, 204, 113, 0.15)' : 'rgba(255, 99, 71, 0.15)',
                        color: tx.type === 'Thu' ? 'var(--accent-green)' : 'var(--accent-red)'
                      }}>
                        {tx.type}
                      </span>
                    </td>
                    <td style={{ padding: '15px 10px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {tx.category}
                    </td>
                    <td style={{ padding: '15px 10px', color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
                      {tx.note || '-'}
                    </td>
                    <td style={{ padding: '15px 10px', fontWeight: 800, textAlign: 'right', color: tx.type === 'Thu' ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                      {tx.type === 'Thu' ? '+' : '-'}{formatMoney(tx.amount)} đ
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.5)', borderRadius: '12px' }}>
            Không có giao dịch nào trong khoảng thời gian này.
          </div>
        )}
      </div>

    </div>
  );
}
