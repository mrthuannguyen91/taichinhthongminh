"use client";

import { useState, useMemo } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { AlertCircle, ArrowUpCircle, Droplets, Target, TrendingUp, Info, Plus, Trash2, CheckCircle2, ShieldCheck } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
};

export default function ForecastDashboard({ historicalTransactions }: { historicalTransactions: any[] }) {
  const forecastData = useMemo(() => {
    const incomeByMonth: Record<string, { total: number, details: Record<string, number> }> = {};
    let totalIncomeLast6Months = 0;
    
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    (historicalTransactions || []).forEach(tx => {
      if (tx.type === 'Thu') {
        const d = new Date(tx.date);
        const key = `${d.getMonth() + 1}/${d.getFullYear()}`;
        if (!incomeByMonth[key]) incomeByMonth[key] = { total: 0, details: {} };
        
        incomeByMonth[key].total += tx.amount;
        incomeByMonth[key].details[tx.category] = (incomeByMonth[key].details[tx.category] || 0) + tx.amount;
        
        if (d >= sixMonthsAgo) {
            totalIncomeLast6Months += tx.amount;
        }
      }
    });

    const avg6Months = totalIncomeLast6Months / 6 || 15000000;

    const data = [];
    for (let i = 0; i < 6; i++) {
        const futureDate = new Date(now.getFullYear(), now.getMonth() + i, 1);
        const month = futureDate.getMonth() + 1;
        const year = futureDate.getFullYear();
        
        // Nội suy cùng kỳ năm ngoái
        const lastYearKey = `${month}/${year - 1}`;
        const lastYearData = incomeByMonth[lastYearKey];
        
        let base = lastYearData ? lastYearData.total : avg6Months;
        let details = lastYearData ? Object.entries(lastYearData.details).map(([k, v]) => ({ name: k, amount: v })) : [{ name: 'Lương cơ bản (Dự phóng)', amount: avg6Months }];

        data.push({
            monthStr: `Tháng ${month}${year !== now.getFullYear() ? ` (${year})` : ''}`,
            month,
            year,
            base: base,
            min: base * 0.9,
            max: base * 1.1,
            details: details
        });
    }
    return data;
  }, [historicalTransactions]);
  // Step 1: Simulator States
  const [baseline, setBaseline] = useState<number>(12000000);
  const [simulatedIncome, setSimulatedIncome] = useState<number>(30000000);
  
  // Step 2: Monthly Balancer States
  const [expenses, setExpenses] = useState<{id: number, name: string, amount: number}[]>([
    { id: 1, name: "Sinh hoạt thiết yếu (Ăn uống, điện nước)", amount: 12000000 },
    { id: 2, name: "Gốc + Lãi nợ Ô tô", amount: 8000000 }
  ]);
  
  const flexible = simulatedIncome <= baseline ? 0 : (simulatedIncome <= 20000000 ? 2000000 : 5000000);
  const overflow = simulatedIncome - baseline - flexible;
  const isOverflow = overflow > 0;
  const isDanger = simulatedIncome < baseline;
  const needFromBuffer = isDanger ? baseline - simulatedIncome : 0;

  // Balancer logic
  const totalExpenses = expenses.reduce((acc, curr) => acc + curr.amount, 0);
  const netBalance = simulatedIncome - totalExpenses;

  const handleAddExpense = () => {
    const newId = expenses.length > 0 ? Math.max(...expenses.map(e => e.id)) + 1 : 1;
    setExpenses([...expenses, { id: newId, name: "Khoản chi mới", amount: 1000000 }]);
  };

  const handleUpdateExpense = (id: number, field: 'name' | 'amount', value: string | number) => {
    setExpenses(expenses.map(e => e.id === id ? { ...e, [field]: value } : e));
  };

  const handleRemoveExpense = (id: number) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Dự Báo & Hồ Chứa</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Mô hình Absolute Buffer kết hợp Zero-Based Budgeting</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '32px' }}>
        {/* Left Column: Buffer Simulation */}
        <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '12px', background: 'rgba(24, 78, 134, 0.1)', borderRadius: '12px', color: 'var(--text-primary)' }}>
              <Droplets size={28} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Bước 1: Giả Lập Thu Nhập</h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', justifyContent: 'space-between', marginBottom: '8px', fontWeight: 600 }}>
                <span>Khóa cứng Sinh Hoạt Phí (Baseline)</span>
                <span style={{ color: 'var(--accent-red)' }}>{formatCurrency(baseline)}</span>
              </label>
              <input 
                type="range" 
                min="5000000" max="25000000" step="1000000" 
                value={baseline} 
                onChange={(e) => setBaseline(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--accent-red)' }}
              />
            </div>

            <div>
              <label style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', justifyContent: 'space-between', marginBottom: '8px', fontWeight: 600 }}>
                <span>Giả lập Thu Nhập Tháng Tới</span>
                <span style={{ color: 'var(--text-primary)', fontSize: '1.2rem' }}>{formatCurrency(simulatedIncome)}</span>
              </label>
              <input 
                type="range" 
                min="5000000" max="100000000" step="1000000" 
                value={simulatedIncome} 
                onChange={(e) => setSimulatedIncome(Number(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--text-primary)' }}
              />
            </div>
          </div>

          <div style={{ padding: '24px', background: isDanger ? 'rgba(255, 99, 71, 0.1)' : (isOverflow ? 'rgba(46, 204, 113, 0.1)' : 'rgba(24, 78, 134, 0.05)'), borderRadius: '16px', border: `2px solid ${isDanger ? '#ff6347' : (isOverflow ? '#2ecc71' : 'transparent')}`, transition: 'all 0.3s' }}>
            {isDanger ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', textAlign: 'center' }}>
                <AlertCircle size={40} color="#ff6347" />
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#ff6347' }}>BÁO ĐỘNG ĐỎ: VÙNG TRŨNG</h3>
                <p>Thu nhập không đủ bù Baseline. Yêu cầu xả Hồ Chứa khẩn cấp để duy trì sinh hoạt.</p>
                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ff6347' }}>Rút: {formatCurrency(needFromBuffer)}</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', textAlign: 'center' }}>
                <div style={{ position: 'relative' }}>
                  <Droplets size={48} color={isOverflow ? "#2ecc71" : "var(--text-primary)"} />
                  {isOverflow && (
                    <div style={{ position: 'absolute', top: -10, right: -10, animation: 'bounce 1s infinite' }}>
                      <ArrowUpCircle size={24} color="#2ecc71" />
                    </div>
                  )}
                </div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: isOverflow ? '#2ecc71' : 'var(--text-primary)' }}>
                  {isOverflow ? 'TRÀN HỒ! (BUFFER OVERFLOW)' : 'TRẠNG THÁI ỔN ĐỊNH'}
                </h3>
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', width: '100%', padding: '16px', background: 'rgba(255,255,255,0.5)', borderRadius: '12px', marginTop: '8px' }}>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>Tiêu vặt / Thưởng</div>
                    <div style={{ fontWeight: 600 }}>{formatCurrency(flexible)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.9rem', color: '#2ecc71', fontWeight: 600 }}>Thặng dư bơm Hồ Chứa</div>
                    <div style={{ fontWeight: 800, color: '#2ecc71', fontSize: '1.2rem' }}>+{formatCurrency(overflow)}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Forecasting */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ padding: '12px', background: 'rgba(229, 126, 61, 0.1)', borderRadius: '12px', color: 'var(--accent-gold)' }}>
                <TrendingUp size={28} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Dự Báo Cuối Năm 2026</h2>
            </div>
            
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Biểu đồ dự phóng dựa trên thu nhập của các tháng cùng kỳ năm trước. Trỏ chuột vào biểu đồ để xem chi tiết từng nguồn thu.</p>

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
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.1)" />
                  <XAxis dataKey="monthStr" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} tickFormatter={(val) => `${val / 1000000}Tr`} dx={-10} />
                  
                  {/* Custom Tooltip */}
                  <Tooltip 
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
                            <h4 style={{ fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px' }}>{label}</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Kịch bản Tốt (+10%):</span>
                                <span style={{ color: '#2ecc71', fontWeight: 600 }}>{formatCurrency(data.max)}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Cơ sở (Base):</span>
                                <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>{formatCurrency(data.base)}</span>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '20px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Kịch bản Xấu (-10%):</span>
                                <span style={{ color: '#e74c3c', fontWeight: 600 }}>{formatCurrency(data.min)}</span>
                              </div>
                            </div>
                            
                            <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px dashed rgba(255,255,255,0.2)' }}>
                              <h5 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Các nguồn thu dự kiến:</h5>
                              {data.details && data.details.map((d: any, idx: number) => (
                                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '4px' }}>
                                  <span style={{ color: 'var(--accent-cyan)' }}>• {d.name}</span>
                                  <span style={{ fontWeight: 600 }}>{formatCurrency(d.amount)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area type="monotone" dataKey="max" name="Kịch bản Tốt" stroke="#2ecc71" fillOpacity={1} fill="url(#colorMax)" />
                  <Area type="monotone" dataKey="base" name="Kỳ vọng (Cơ sở)" stroke="var(--text-primary)" fillOpacity={1} fill="url(#colorBase)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* NEW SECTION: Detailed Statistical Table */}
      <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '12px', background: 'rgba(52, 152, 219, 0.1)', borderRadius: '12px', color: '#3498db' }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Bảng Thống Kê Phân Tích Dòng Tiền</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Phân rã chi tiết thu nhập dự kiến theo từng tháng dựa trên lịch sử.</p>
          </div>
        </div>

        <div className="data-table-container">
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', background: 'rgba(255,255,255,0.4)', borderRadius: '12px', overflow: 'hidden' }}>
            <thead style={{ background: 'rgba(24, 78, 134, 0.05)' }}>
              <tr>
                <th style={{ padding: '16px', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>Kỳ Dự Báo</th>
                <th style={{ padding: '16px', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>Kịch Bản Xấu (-10%)</th>
                <th style={{ padding: '16px', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>Kỳ Vọng Cơ Sở (Base)</th>
                <th style={{ padding: '16px', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>Kịch Bản Tốt (+10%)</th>
                <th style={{ padding: '16px', fontWeight: 600, color: 'var(--text-secondary)', borderBottom: '1px solid rgba(0,0,0,0.1)' }}>Cơ Cấu Nguồn Thu</th>
              </tr>
            </thead>
            <tbody>
              {forecastData.map((row, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(0,0,0,0.05)', background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.2)' }}>
                  <td style={{ padding: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>{row.monthStr}</td>
                  <td style={{ padding: '16px', fontWeight: 600, color: '#e74c3c' }}>{formatCurrency(row.min)}</td>
                  <td style={{ padding: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{formatCurrency(row.base)}</td>
                  <td style={{ padding: '16px', fontWeight: 600, color: '#2ecc71' }}>{formatCurrency(row.max)}</td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {row.details && row.details.map((d: any, dIdx: number) => (
                        <div key={dIdx} style={{ display: 'flex', justifyContent: 'space-between', gap: '20px', fontSize: '0.9rem' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>• {d.name}</span>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{formatCurrency(d.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW SECTION: Monthly Budget Balancer */}
      <div className="glass-card" style={{ padding: '32px', display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ padding: '12px', background: 'rgba(46, 204, 113, 0.1)', borderRadius: '12px', color: '#2ecc71' }}>
              <ShieldCheck size={28} />
            </div>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>Bước 2: Bảng Cân Đối Ngân Sách Tháng (Zero-Based Budgeting)</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Liệt kê chính xác những khoản anh bắt buộc phải chi trong tháng tới.</p>
            </div>
          </div>
          
          <button 
            onClick={handleAddExpense}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', background: 'var(--accent-gold)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }}
          >
            <Plus size={18} /> Thêm khoản chi
          </button>
        </div>

        <div style={{ background: 'rgba(255,255,255,0.4)', borderRadius: '16px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
          {expenses.map((expense) => (
            <div key={expense.id} className="mobile-stack" style={{ display: 'flex', padding: '16px 24px', borderBottom: '1px solid rgba(0,0,0,0.05)', alignItems: 'center', gap: '16px' }}>
              <input 
                type="text" 
                value={expense.name}
                onChange={(e) => handleUpdateExpense(expense.id, 'name', e.target.value)}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.1)', background: '#fff', fontSize: '1rem', color: 'var(--text-primary)' }}
                placeholder="Tên khoản dự chi (VD: Tiền học con)"
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <input 
                  type="number" 
                  value={expense.amount}
                  onChange={(e) => handleUpdateExpense(expense.id, 'amount', Number(e.target.value))}
                  style={{ width: '150px', padding: '10px', borderRadius: '8px', border: '1px solid rgba(0,0,0,0.1)', background: '#fff', fontSize: '1rem', fontWeight: 600, color: 'var(--accent-red)', textAlign: 'right' }}
                />
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>VNĐ</span>
              </div>
              <button 
                onClick={() => handleRemoveExpense(expense.id)}
                style={{ background: 'transparent', border: 'none', color: '#ff6347', cursor: 'pointer', padding: '8px' }}
                title="Xóa khoản chi"
              >
                <Trash2 size={20} />
              </button>
            </div>
          ))}
          
          {/* Total Row */}
          <div style={{ display: 'flex', padding: '20px 24px', background: 'rgba(0,0,0,0.02)', alignItems: 'center', justifyContent: 'flex-end', gap: '16px' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)' }}>Tổng cộng phải chi:</span>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent-red)' }}>{formatCurrency(totalExpenses)}</span>
          </div>
        </div>

        {/* Balancing Result */}
        <div className="mobile-stack" style={{ 
          padding: '24px', 
          borderRadius: '16px', 
          background: netBalance >= 0 ? 'rgba(46, 204, 113, 0.15)' : 'rgba(255, 99, 71, 0.15)',
          border: `2px solid ${netBalance >= 0 ? '#2ecc71' : '#ff6347'}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: netBalance >= 0 ? '#2ecc71' : '#ff6347', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {netBalance >= 0 ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
              {netBalance >= 0 ? 'CÂN ĐỐI AN TOÀN' : 'NGUY HIỂM: THÂM HỤT NGÂN SÁCH!'}
            </h3>
            <p style={{ color: 'var(--text-primary)', marginTop: '4px', fontWeight: 500 }}>
              Thu nhập dự kiến: {formatCurrency(simulatedIncome)}
            </p>
          </div>
          
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', fontWeight: 600, marginBottom: '4px' }}>
              {netBalance >= 0 ? 'SỐ DƯ BỎ ỐNG HEO (THẶNG DƯ):' : 'CẦN BÙ ĐẮP (THIẾU):'}
            </div>
            <div style={{ fontSize: '2.5rem', fontWeight: 900, color: netBalance >= 0 ? '#2ecc71' : '#ff6347' }}>
              {netBalance > 0 ? '+' : ''}{formatCurrency(netBalance)}
            </div>
          </div>
        </div>

        {netBalance > 0 && (
          <div style={{ padding: '16px', background: 'rgba(24, 78, 134, 0.05)', borderRadius: '12px', borderLeft: '4px solid var(--text-primary)' }}>
            <p style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
              💡 Lời khuyên: Anh đang thặng dư <span style={{ color: '#2ecc71' }}>{formatCurrency(netBalance)}</span>. Hãy lập tức chuyển số tiền này vào tài khoản Hồ Chứa ngay khi nhận lương để tránh bị cám dỗ chi tiêu lẹm vào nhé!
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
