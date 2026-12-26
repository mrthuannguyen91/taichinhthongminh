'use client';

import { useState, useMemo, useTransition, useEffect } from 'react';
import { updateBudgets, pumpToBuffer, Account } from '@/app/actions';
import { Save, Edit3, ShieldAlert, Droplets, Target, X, Sparkles } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

interface Props {
  initialBudgets: Record<string, number>;
  transactions: any[];
  accounts: Account[];
}

export default function BudgetManager({ initialBudgets, transactions, accounts }: Props) {
  const [budgets, setBudgets] = useState<Record<string, number>>(initialBudgets);
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  
  const aiPrediction = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    const validIncomes = transactions.filter(t => 
      t.type === 'Thu' && 
      t.category !== 'Điều chỉnh nhanh' && 
      t.category !== 'Hoàn trả' &&
      t.category !== 'Thu hồi nợ'
    );

    let lastMonthIncome = 0;
    let prevMonthIncome = 0;
    let prevPrevMonthIncome = 0;

    validIncomes.forEach(t => {
      const d = new Date(t.date);
      const diffMonths = (currentYear - d.getFullYear()) * 12 + (currentMonth - d.getMonth());
      if (diffMonths === 1) lastMonthIncome += t.amount;
      if (diffMonths === 2) prevMonthIncome += t.amount;
      if (diffMonths === 3) prevPrevMonthIncome += t.amount;
    });

    const monthsWithIncome = [lastMonthIncome, prevMonthIncome, prevPrevMonthIncome].filter(v => v > 0);
    if (monthsWithIncome.length === 0) return { amount: 30000000, breakdown: [] };
    const average = monthsWithIncome.reduce((a, b) => a + b, 0) / monthsWithIncome.length;
    
    // Create breakdown labels
    const formatM = (m: number, y: number) => `Tháng ${m+1}/${y}`;
    const getLabel = (offset: number) => {
      let m = currentMonth - offset;
      let y = currentYear;
      if (m < 0) { m += 12; y -= 1; }
      return formatM(m, y);
    }

    const breakdown = [];
    if (lastMonthIncome > 0) breakdown.push({ label: getLabel(1), val: lastMonthIncome });
    if (prevMonthIncome > 0) breakdown.push({ label: getLabel(2), val: prevMonthIncome });
    if (prevPrevMonthIncome > 0) breakdown.push({ label: getLabel(3), val: prevPrevMonthIncome });

    return { amount: Math.round(average / 100000) * 100000, breakdown };
  }, [transactions]);

  const [expectedIncome, setExpectedIncome] = useState<number>(aiPrediction.amount);
  const [isAiMode, setIsAiMode] = useState(true);
  const [showPumpModal, setShowPumpModal] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isAiMode) {
      setExpectedIncome(aiPrediction.amount);
    }
  }, [aiPrediction.amount, isAiMode]);

  // Tính tổng chi tiêu trong tháng hiện tại
  const expensesThisMonth = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const expenses: Record<string, number> = {};
    Object.keys(initialBudgets).forEach(k => expenses[k] = 0);

    transactions.forEach(tx => {
      if (tx.type === 'Chi') {
        const d = new Date(tx.date);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
          expenses[tx.category] = (expenses[tx.category] || 0) + (tx.amount || 0);
        }
      }
    });
    return expenses;
  }, [transactions, initialBudgets]);

  const totalBaseline = useMemo(() => {
    return Object.values(budgets).reduce((sum, val) => sum + (val || 0), 0);
  }, [budgets]);

  const khaDungBalance = accounts.filter(a => a.type === 'Khả dụng').reduce((sum, a) => sum + (a.balance || 0), 0);
  const expectedSurplus = expectedIncome - totalBaseline;
  const realSurplus = khaDungBalance - totalBaseline;

  const router = useRouter();

  const handleSave = () => {
    startTransition(async () => {
      await updateBudgets(budgets);
      setIsEditing(false);
    });
  };

  const handlePumpClick = () => {
    if (realSurplus <= 0) return;
    setShowPumpModal(true);
  };

  const executePump = () => {
    if (realSurplus <= 0 || !selectedAccountId) {
      alert("Vui lòng chọn ví nguồn hợp lệ.");
      return;
    }
    startTransition(async () => {
      const res = await pumpToBuffer(realSurplus, selectedAccountId);
      if (res && res.error) {
        alert(res.error);
      } else {
        setShowPumpModal(false);
        router.push('/buffer');
      }
    });
  };

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(v);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', paddingBottom: '60px' }}>
      
      {/* KHU VỰC CÂN ĐỐI NGÂN SÁCH TRUNG TÂM */}
      <div className="glass-card" style={{ padding: '30px', borderTop: '4px solid var(--accent-gold)' }}>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Target size={28} color="var(--accent-gold)" /> Cân Đối Ngân Sách Đầu Vào
        </h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '30px', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(255,255,255,0.5)', padding: '20px', borderRadius: '15px', border: '1px solid rgba(0,0,0,0.05)' }}>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', justifyContent: 'space-between', marginBottom: '8px', fontWeight: 600 }}>
              <span className="text-secondary">Thu Nhập Dự Kiến (Tháng tới)</span>
              <span style={{ fontSize: '1.2rem', color: isAiMode ? '#10b981' : 'var(--text-primary)', fontWeight: 800 }}>
                {isAiMode && <Sparkles size={16} style={{ display: 'inline', marginRight: '5px', marginBottom: '-2px' }} />}
                {formatMoney(expectedIncome)}
              </span>
            </label>
            <input 
              type="range" 
              min="5000000" max="150000000" step="500000" 
              value={expectedIncome} 
              onChange={(e) => {
                setExpectedIncome(Number(e.target.value));
                setIsAiMode(false);
              }}
              style={{ width: '100%', accentColor: isAiMode ? '#10b981' : 'var(--text-primary)', cursor: 'grab' }}
              title="Kéo thanh trượt để tự điều chỉnh"
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
                {isAiMode ? '* AI đang bật' : '* Đã chuyển sang chế độ Mô phỏng thủ công'}
              </span>
              {!isAiMode && (
                <button 
                  onClick={() => setIsAiMode(true)}
                  style={{ background: 'none', border: 'none', color: '#10b981', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
                >
                  Khôi phục AI
                </button>
              )}
            </div>
            
            {isAiMode && aiPrediction.breakdown.length > 0 && (
              <div style={{ marginTop: '15px', padding: '12px', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#10b981', marginBottom: '8px', textTransform: 'uppercase' }}>
                  Bảng tính minh bạch của AI:
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  {aiPrediction.breakdown.map((b, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      <span>Thu nhập {b.label}:</span>
                      <span style={{ fontWeight: 600 }}>{formatMoney(b.val)} đ</span>
                    </div>
                  ))}
                  <div style={{ borderTop: '1px dashed rgba(16, 185, 129, 0.3)', margin: '5px 0' }}></div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 800 }}>
                    <span>Dự phóng bình quân:</span>
                    <span style={{ color: '#10b981' }}>{formatMoney(aiPrediction.amount)} đ</span>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          <div style={{ background: 'rgba(255,255,255,0.5)', padding: '20px', borderRadius: '15px', border: '1px solid rgba(0,0,0,0.05)' }}>
            <label style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', justifyContent: 'space-between', marginBottom: '10px', fontWeight: 600 }}>
              <span className="text-secondary">Tổng Hạn Mức Chi Tiêu (Baseline)</span>
              <span style={{ fontSize: '1.2rem', color: 'var(--accent-red)', fontWeight: 800 }}>{formatMoney(totalBaseline)}</span>
            </label>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Được cộng dồn tự động từ các danh mục chi tiêu bên dưới.
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '30px' }}>
          {/* MÔ PHỎNG DỰ KIẾN */}
          <div style={{ 
            padding: '20px', 
            background: expectedSurplus >= 0 ? 'rgba(46, 204, 113, 0.1)' : 'rgba(255, 99, 71, 0.1)', 
            borderRadius: '15px', 
            border: `1px solid ${expectedSurplus >= 0 ? 'rgba(46, 204, 113, 0.3)' : 'rgba(255, 99, 71, 0.3)'}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center'
          }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '5px' }}>
              THẶNG DƯ DỰ KIẾN (MÔ PHỎNG)
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, color: expectedSurplus >= 0 ? '#2ecc71' : '#ff6347' }}>
              {expectedSurplus > 0 ? '+' : ''}{formatMoney(expectedSurplus)}
            </div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '5px' }}>
              Dựa trên thu nhập dự kiến tháng tới.
            </div>
          </div>

          {/* THẶNG DƯ THỰC TẾ (CÓ THỂ BƠM) */}
          <div style={{ 
            padding: '20px', 
            background: realSurplus > 0 ? 'rgba(46, 204, 113, 0.15)' : 'rgba(255, 255, 255, 0.5)', 
            borderRadius: '15px', 
            border: `2px dashed ${realSurplus > 0 ? '#2ecc71' : 'var(--border-color)'}`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            position: 'relative'
          }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 600, color: realSurplus > 0 ? '#2ecc71' : 'var(--text-secondary)', marginBottom: '5px' }}>
              THẶNG DƯ THỰC TẾ TRONG VÍ
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, color: realSurplus > 0 ? '#2ecc71' : 'var(--text-primary)' }}>
              {realSurplus > 0 ? '+' : ''}{formatMoney(realSurplus)}
            </div>
            {realSurplus > 0 ? (
              <button 
                onClick={handlePumpClick}
                disabled={isPending}
                style={{ 
                  marginTop: '15px',
                  background: '#2ecc71', color: '#fff', border: 'none', padding: '10px 20px', 
                  borderRadius: '8px', fontWeight: 700, fontSize: '0.9rem', cursor: isPending ? 'wait' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 4px 15px rgba(46, 204, 113, 0.4)',
                  opacity: isPending ? 0.7 : 1
                }}>
                <Droplets size={18} /> {isPending ? 'Đang bơm...' : 'Đổ Vào Hồ Chứa Ô Tô'}
              </button>
            ) : (
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '5px' }}>
                Tiền mặt hiện tại không đủ để trích lập thặng dư.
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '20px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Chi Tiết Hạn Mức Từng Danh Mục</h2>
        </div>
        <div>
          {isEditing ? (
            <button className="btn btn-primary" onClick={handleSave} disabled={isPending}>
              {isPending ? 'Đang lưu...' : <><Save size={18} /> Lưu Hạn Mức</>}
            </button>
          ) : (
            <button className="btn" onClick={() => setIsEditing(true)} style={{ background: 'var(--accent-cyan)', color: '#fff' }}>
              <Edit3 size={18} /> Sửa Hạn Mức
            </button>
          )}
        </div>
      </div>

      {/* CHI TIẾT NGÂN SÁCH TỪNG DANH MỤC */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
        {Object.keys(budgets).map(category => {
          const limit = budgets[category];
          const spent = expensesThisMonth[category] || 0;
          const ratio = limit > 0 ? (spent / limit) * 100 : 0;
          
          let color = 'var(--accent-green)'; // Safe
          let bgGradient = 'rgba(16, 185, 129, 0.05)';
          if (ratio > 80) {
            color = 'var(--accent-red)'; // Danger
            bgGradient = 'rgba(239, 68, 68, 0.05)';
          } else if (ratio > 50) {
            color = 'var(--accent-gold)'; // Warning
            bgGradient = 'rgba(245, 158, 11, 0.05)';
          }

          return (
            <div key={category} className="glass-card" style={{ padding: '25px', background: bgGradient, border: `1px solid ${color}40`, display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{category}</div>
                {ratio > 100 && !isEditing && (
                  <div style={{ background: 'var(--accent-red)', color: '#fff', padding: '2px 8px', borderRadius: '12px', fontSize: '0.75rem', fontWeight: 700 }}>
                    VƯỢT MỨC
                  </div>
                )}
              </div>

              {isEditing ? (
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '15px', borderRadius: '12px', border: '1px dashed var(--accent-cyan)' }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '5px', display: 'block' }}>Thiết lập hạn mức mới (VNĐ):</label>
                  <input 
                    type="number" 
                    value={limit || ''} 
                    onChange={e => setBudgets({...budgets, [category]: parseInt(e.target.value) || 0})}
                    placeholder="Nhập số tiền..."
                    className="input-field"
                    style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-cyan)' }}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '5px' }}>
                      <span style={{ fontSize: '1.8rem', fontWeight: 900, color: color }}>{formatMoney(spent)}</span>
                      <span style={{ fontSize: '1rem', color: 'var(--text-secondary)', fontWeight: 600 }}>/ {formatMoney(limit)} đ</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div style={{ width: '100%', height: '10px', background: 'rgba(0,0,0,0.1)', borderRadius: '5px', overflow: 'hidden' }}>
                      <div style={{ 
                        width: `${Math.min(100, ratio)}%`, 
                        height: '100%', 
                        background: color,
                        transition: 'width 0.5s ease-out, background 0.3s'
                      }}></div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '0.9rem', fontWeight: 600 }}>
                      <span style={{ color: color }}>Đã dùng {ratio.toFixed(1)}%</span>
                      <span className="text-secondary">Còn lại: {formatMoney(Math.max(0, limit - spent))} đ</span>
                    </div>
                  </div>
                </>
              )}

            </div>
          );
        })}
      </div>

      {showPumpModal && mounted && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 99999 }}>
          <div className="glass-card animate-fade-in" style={{ padding: '30px', width: '90%', maxWidth: '400px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Bơm Thặng Dư</h3>
              <X cursor="pointer" onClick={() => setShowPumpModal(false)} />
            </div>
            <p className="text-secondary" style={{ marginBottom: '20px' }}>
              Bạn đang đổ <strong>{formatMoney(realSurplus)}</strong> vào Hồ Chứa. Vui lòng chọn ví để trích tiền:
            </p>
            <div className="input-group">
              <label>Ví nguồn (Tiền khả dụng)</label>
              <select 
                className="input-field" 
                value={selectedAccountId} 
                onChange={(e) => setSelectedAccountId(e.target.value)}
              >
                <option value="">-- Chọn ví --</option>
                {accounts?.filter(a => a.type === 'Khả dụng').map(acc => (
                  <option key={acc.id} value={acc.id}>{acc.name} (Số dư: {formatMoney(acc.balance)})</option>
                ))}
              </select>
            </div>
            <button 
              className="btn btn-primary" 
              style={{ width: '100%', marginTop: '10px' }}
              onClick={executePump}
              disabled={!selectedAccountId || isPending}
            >
              {isPending ? 'Đang xử lý...' : 'Xác nhận Bơm'}
            </button>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
