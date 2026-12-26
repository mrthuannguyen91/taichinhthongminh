'use client';

import { useState, useTransition, useEffect } from 'react';
import { Calculator, TrendingUp, TrendingDown, Minus, Save, History, Check, Loader2, Calendar, ArrowRight, ArrowDownRight, ArrowUpRight, Activity } from 'lucide-react';
import { Snapshot, createSnapshot } from '@/app/actions';
import { createPortal } from 'react-dom';

interface Props {
  netWorth: string;
  rawNetWorth: number;
  rawShortTermNetWorth: number;
  shortTermNetWorth: string;
  liquidNetWorth: string;
  totalAssets: string;
  totalLiabilities: string;
  khaDung: string;
  tichLuy: string;
  duThu: string;
  duKienChi: string;
  carDebt: string;
  snapshots: Snapshot[];
  allTransactions: any[];
}

export default function NetWorthHeader({ netWorth, rawNetWorth, rawShortTermNetWorth, shortTermNetWorth, liquidNetWorth, totalAssets, totalLiabilities, khaDung, tichLuy, duThu, duKienChi, carDebt, snapshots, allTransactions }: Props) {
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'short' | 'long'>('short');
  const [isSnapshotModalOpen, setIsSnapshotModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [snapshotNote, setSnapshotNote] = useState('');
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);

  // We use both rawShortTermNetWorth and rawNetWorth for Comprehensive Snapshots
  const latestSnapshot = snapshots.length > 0 ? snapshots[0] : null;
  const deltaShortTerm = latestSnapshot ? rawShortTermNetWorth - (latestSnapshot.shortTermNetWorth || 0) : 0;
  const deltaNetWorth = latestSnapshot ? rawNetWorth - (latestSnapshot.netWorth || 0) : 0;
  
  const formatDelta = (val: number) => {
    const sign = val > 0 ? '+' : val < 0 ? '-' : '';
    return `${sign} ${new Intl.NumberFormat('vi-VN').format(Math.abs(val))} đ`;
  };

  const calculateDaysAgo = (isoString: string) => {
    const diff = new Date().getTime() - new Date(isoString).getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return 'hôm nay';
    return `${days} ngày trước`;
  };

  const handleSaveSnapshot = async () => {
    setIsSavingSnapshot(true);
    await createSnapshot(rawNetWorth, rawShortTermNetWorth, deltaNetWorth, deltaShortTerm, snapshotNote);
    setIsSavingSnapshot(false);
    setIsSnapshotModalOpen(false);
    setSnapshotNote('');
  };

  const getBreakdown = (currentSnapshot: Snapshot, previousSnapshot: Snapshot | undefined) => {
    const fromTime = previousSnapshot ? new Date(previousSnapshot.timestamp).getTime() : 0;
    const toTime = new Date(currentSnapshot.timestamp).getTime();
    
    let totalIncome = 0;
    let totalExpense = 0;
    const incomes: any[] = [];
    const expenses: any[] = [];
    
    (allTransactions || []).forEach((tx: any) => {
      const txTime = (tx.date?.toDate ? tx.date.toDate() : new Date(tx.date)).getTime();
      if (txTime > fromTime && txTime <= toTime) {
        if (tx.type === 'Thu') {
          totalIncome += tx.amount;
          incomes.push(tx);
        } else if (tx.type === 'Chi') {
          totalExpense += tx.amount;
          expenses.push(tx);
        }
      }
    });

    incomes.sort((a, b) => b.amount - a.amount);
    expenses.sort((a, b) => b.amount - a.amount);
    
    return { totalIncome, totalExpense, incomes, expenses, totalTxs: incomes.length + expenses.length, daysDiff: previousSnapshot ? Math.max(1, Math.floor((toTime - fromTime) / (1000 * 60 * 60 * 24))) : 0 };
  }

  return (
    <section style={{ textAlign: 'center' }}>
      
      {/* NÚT CHUYỂN ĐỔI CHẾ ĐỘ XEM */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', background: 'rgba(0,0,0,0.05)', borderRadius: '30px', padding: '5px' }}>
          <button 
            onClick={() => setViewMode('short')}
            style={{ 
              padding: '8px 20px', 
              borderRadius: '25px', 
              border: 'none', 
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              background: viewMode === 'short' ? '#10b981' : 'transparent',
              color: viewMode === 'short' ? '#fff' : 'var(--text-secondary)',
              transition: 'all 0.3s'
            }}
          >
            Ngắn hạn (Sinh hoạt)
          </button>
          <button 
            onClick={() => setViewMode('long')}
            style={{ 
              padding: '8px 20px', 
              borderRadius: '25px', 
              border: 'none', 
              fontWeight: 700,
              fontSize: '0.9rem',
              cursor: 'pointer',
              background: viewMode === 'long' ? 'var(--text-primary)' : 'transparent',
              color: viewMode === 'long' ? '#fff' : 'var(--text-secondary)',
              transition: 'all 0.3s'
            }}
          >
            Dài hạn (Đầu tư & Nợ)
          </button>
        </div>
      </div>

      <h1 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          fontSize: '1.2rem', 
          fontWeight: 800, 
          marginBottom: '5px', 
          color: 'var(--text-secondary)', 
          letterSpacing: '1px', 
          cursor: 'pointer', 
          display: 'inline-flex', 
          alignItems: 'center', 
          gap: '8px',
          padding: '8px 15px',
          borderRadius: '30px',
          transition: 'background 0.2s',
          background: isOpen ? 'rgba(106, 47, 42, 0.05)' : 'transparent',
          textTransform: 'uppercase'
        }}
        className="hover-bg-light"
        title="Nhấn để xem diễn giải công thức"
      >
        {viewMode === 'short' ? 'TÍCH LŨY RÒNG (KHÔNG TÍNH NỢ XE)' : 'TỔNG TÀI SẢN RÒNG'} <Calculator size={18}/>
      </h1>
      
      <div 
        className={`net-worth-number ${viewMode === 'short' ? "" : "text-gradient"}`}
        style={{ 
          color: viewMode === 'short' ? '#10b981' : 'inherit'
        }}
        onClick={() => setIsOpen(!isOpen)}
        title="Nhấn để xem diễn giải công thức"
      >
        {viewMode === 'short' ? shortTermNetWorth : netWorth}
      </div>
      
      <div 
        style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', marginTop: '10px', fontWeight: 600 }}
      >
        {viewMode === 'short' ? (
          <>Tiền mặt khả dụng hiện có: <span style={{ color: 'var(--text-primary)' }}>{liquidNetWorth}</span></>
        ) : (
          <>Dư nợ dài hạn (Ô tô): <span style={{ color: 'var(--text-red)' }}>{carDebt}</span></>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginTop: '15px', gap: '10px' }}>
        {latestSnapshot ? (
          <div 
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              background: deltaShortTerm > 0 ? 'rgba(16, 185, 129, 0.1)' : deltaShortTerm < 0 ? 'rgba(225, 29, 72, 0.1)' : 'rgba(0,0,0,0.05)',
              border: `1px solid ${deltaShortTerm > 0 ? 'rgba(16, 185, 129, 0.3)' : deltaShortTerm < 0 ? 'rgba(225, 29, 72, 0.3)' : 'rgba(0,0,0,0.1)'}`,
              padding: '6px 15px',
              borderRadius: '20px',
            }}
            title={mounted ? `Chốt sổ lần cuối: ${new Date(latestSnapshot.timestamp).toLocaleString('vi-VN')}` : 'Đang tải...'}
          >
            {deltaShortTerm > 0 ? <TrendingUp size={16} color="#10b981" /> : deltaShortTerm < 0 ? <TrendingDown size={16} color="#e11d48" /> : <Minus size={16} color="var(--text-secondary)" />}
            <span style={{ 
              fontSize: '0.9rem', 
              fontWeight: 700,
              color: deltaShortTerm > 0 ? '#10b981' : deltaShortTerm < 0 ? '#e11d48' : 'var(--text-secondary)'
            }}>
              {deltaShortTerm === 0 ? `Tích lũy ròng không đổi so với ${calculateDaysAgo(latestSnapshot.timestamp)}` : `${formatDelta(deltaShortTerm)} so với ${calculateDaysAgo(latestSnapshot.timestamp)}`}
            </span>
          </div>
        ) : (
          <div style={{ padding: '6px 15px', background: 'rgba(0,0,0,0.05)', borderRadius: '20px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
            Chưa có dữ liệu chốt sổ
          </div>
        )}

        <button 
          onClick={() => setIsSnapshotModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '5px',
            background: 'var(--text-primary)',
            color: '#fff',
            border: 'none',
            padding: '6px 15px',
            borderRadius: '20px',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: 700,
            transition: 'all 0.2s'
          }}
          className="hover-scale"
        >
          <Save size={16} /> Chốt Sổ
        </button>

        <button 
          onClick={() => setIsHistoryModalOpen(true)}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            color: 'var(--text-secondary)',
            border: '1px solid var(--border-color)',
            padding: '6px 10px',
            borderRadius: '20px',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          className="hover-bg-light"
          title="Nhật ký Chu kỳ"
        >
          <History size={16} />
        </button>
      </div>

      {/* CHI TIẾT CÔNG THỨC */}
      {isOpen && (
        <div className="animate-fade-in-opacity" style={{ marginTop: '30px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
           <div className="glass-card" style={{ padding: '25px', width: '100%', maxWidth: '600px', textAlign: 'left', border: '2px solid var(--border-highlight)' }}>
              <h3 style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '15px', marginBottom: '20px', color: 'var(--text-primary)', textAlign: 'center', fontSize: '1.3rem' }}>
                GIẢI TRÌNH CÔNG THỨC
              </h3>
              
              {/* ASSETS */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>1. TỔNG TÀI SẢN (+)</span>
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--accent-green)' }}>{totalAssets}</span>
              </div>
              <div style={{ paddingLeft: '20px', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '25px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed rgba(123, 162, 194, 0.2)', paddingBottom: '5px' }}>
                   <span>- Tiền cơ động (Khả dụng):</span> <span>{khaDung}</span>
                 </div>
                 <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed rgba(123, 162, 194, 0.2)', paddingBottom: '5px' }}>
                   <span>- Tài sản sinh lời (Tích lũy & Hũ):</span> <span>{tichLuy}</span>
                 </div>
                 <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                   <span>- Khoản dự thu:</span> <span>{duThu}</span>
                 </div>
              </div>

              {/* LIABILITIES */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>2. CÁC KHOẢN PHẢI TRẢ (-)</span>
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-red)' }}>
                  {viewMode === 'short' ? duKienChi : totalLiabilities}
                </span>
              </div>
              <div style={{ paddingLeft: '20px', fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '25px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                 <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed rgba(123, 162, 194, 0.2)', paddingBottom: '5px' }}>
                   <span>- Nợ ngắn hạn (Dự kiến chi):</span> <span>{duKienChi}</span>
                 </div>
                 {viewMode === 'long' && (
                   <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                     <span>- Nợ dài hạn (Dư nợ Ô tô):</span> <span style={{color: 'var(--text-red)'}}>{carDebt}</span>
                   </div>
                 )}
              </div>

              {/* TOTAL */}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid var(--border-color)', paddingTop: '20px', marginTop: '10px' }}>
                <span style={{ fontWeight: 900, fontSize: '1.3rem', color: 'var(--text-primary)' }}>
                  = {viewMode === 'short' ? 'TÍCH LŨY RÒNG' : 'TỔNG TÀI SẢN RÒNG'}
                </span>
                <span style={{ fontWeight: 900, fontSize: '1.3rem', color: viewMode === 'short' ? '#10b981' : 'var(--text-red)' }}>
                  {viewMode === 'short' ? shortTermNetWorth : netWorth}
                </span>
              </div>
           </div>
        </div>
      )}

      {/* MODAL CHỐT SỔ */}
      {isSnapshotModalOpen && mounted && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(5px)' }}>
          <div className="animate-fade-in" style={{ background: 'var(--bg-main)', borderRadius: '20px', padding: 'clamp(15px, 5vw, 30px)', width: '90%', maxWidth: '400px', textAlign: 'center', boxShadow: '0 20px 60px rgba(0,0,0,0.1)' }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '20px' }}>Chốt Sổ Chu Kỳ 📸</h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '15px', marginBottom: '20px' }}>
              <div style={{ background: 'rgba(0,0,0,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>Tích Lũy Ròng (Dòng tiền)</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>{shortTermNetWorth}</div>
                {latestSnapshot && (
                  <>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Biến động:</div>
                    <div style={{ 
                      fontSize: '1.1rem', 
                      fontWeight: 900, 
                      color: deltaShortTerm > 0 ? 'var(--accent-green)' : deltaShortTerm < 0 ? 'var(--accent-red)' : 'var(--text-primary)' 
                    }}>
                      {deltaShortTerm > 0 ? 'TĂNG' : deltaShortTerm < 0 ? 'GIẢM' : 'ĐỨNG YÊN'} {formatDelta(deltaShortTerm)}
                    </div>
                  </>
                )}
              </div>

              <div style={{ background: 'rgba(0,0,0,0.02)', padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>Tổng Tài Sản Ròng</div>
                <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>{netWorth}</div>
                {latestSnapshot && (
                  <>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Biến động:</div>
                    <div style={{ 
                      fontSize: '1.1rem', 
                      fontWeight: 900, 
                      color: deltaNetWorth > 0 ? 'var(--accent-green)' : deltaNetWorth < 0 ? 'var(--accent-red)' : 'var(--text-primary)' 
                    }}>
                      {deltaNetWorth > 0 ? 'TĂNG' : deltaNetWorth < 0 ? 'GIẢM' : 'ĐỨNG YÊN'} {formatDelta(deltaNetWorth)}
                    </div>
                  </>
                )}
              </div>
            </div>

            <input 
              type="text" 
              placeholder="Ghi chú (Vd: Chốt sổ sau chuyến đi du lịch...)" 
              value={snapshotNote}
              onChange={(e) => setSnapshotNote(e.target.value)}
              style={{ width: '100%', padding: '12px 15px', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '20px', background: 'var(--bg-secondary)', fontSize: '0.95rem' }}
            />

            <div style={{ display: 'flex', gap: '10px' }}>
              <button 
                onClick={() => setIsSnapshotModalOpen(false)}
                style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '12px', cursor: 'pointer', fontWeight: 600 }}
              >
                Hủy
              </button>
              <button 
                onClick={handleSaveSnapshot}
                disabled={isSavingSnapshot}
                style={{ flex: 2, padding: '12px', background: 'var(--text-primary)', color: '#fff', border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: 800, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
              >
                {isSavingSnapshot ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}
                Lưu Mốc Này
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODAL LỊCH SỬ CHU KỲ (PREMIUM TIMELINE) */}
      {isHistoryModalOpen && mounted && createPortal(
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(8px)' }}>
          <div className="animate-fade-in" style={{ padding: 'clamp(15px, 5vw, 30px)', width: '95%', maxWidth: '800px', maxHeight: '85vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-main)', borderRadius: '24px', boxShadow: '0 25px 80px rgba(0,0,0,0.15)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '25px', paddingBottom: '15px', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <History size={24} color="var(--text-primary)" />
                <h3 style={{ fontSize: '1.6rem', fontWeight: 900 }}>Nhật Ký Chu Kỳ</h3>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} style={{ background: 'rgba(0,0,0,0.05)', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: 'var(--text-secondary)' }} className="hover-scale">&times;</button>
            </div>
            
            <div style={{ flex: 1, overflowY: 'auto', paddingRight: '10px', position: 'relative' }}>
              {snapshots.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px 0', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '15px' }}>
                  <Calendar size={48} opacity={0.3} />
                  <p>Chưa có bản ghi nào. Hãy lưu Mốc Số 0 ngay hôm nay!</p>
                </div>
              ) : (
                <div style={{ position: 'relative', paddingLeft: '25px' }}>
                  {/* Trục dọc Timeline */}
                  <div style={{ position: 'absolute', left: '11px', top: '20px', bottom: '20px', width: '3px', background: 'linear-gradient(to bottom, var(--border-color) 0%, transparent 100%)', borderRadius: '3px' }}></div>
                  
                  {snapshots.map((snap, i) => {
                    const prevSnap = snapshots[i + 1]; // because sorted descending
                    const breakdown = getBreakdown(snap, prevSnap);
                    
                    const isPositive = snap.deltaShortTerm > 0;
                    const isNegative = snap.deltaShortTerm < 0;
                    const gradientBg = isPositive 
                      ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.02) 100%)'
                      : isNegative 
                        ? 'linear-gradient(135deg, rgba(225, 29, 72, 0.1) 0%, rgba(225, 29, 72, 0.02) 100%)'
                        : 'linear-gradient(135deg, rgba(0, 0, 0, 0.05) 0%, transparent 100%)';
                        
                    const borderColor = isPositive ? 'rgba(16, 185, 129, 0.3)' : isNegative ? 'rgba(225, 29, 72, 0.3)' : 'rgba(0,0,0,0.1)';

                    return (
                      <div key={snap.id} style={{ position: 'relative', marginBottom: '30px' }}>
                        {/* Cục tròn Timeline Node */}
                        <div style={{ 
                          position: 'absolute', left: '-30px', top: '20px', width: '16px', height: '16px', 
                          background: isPositive ? '#10b981' : isNegative ? '#e11d48' : 'var(--text-secondary)',
                          border: '3px solid var(--bg-main)', borderRadius: '50%', zIndex: 2,
                          boxShadow: `0 0 10px ${isPositive ? 'rgba(16,185,129,0.5)' : isNegative ? 'rgba(225,29,72,0.5)' : 'rgba(0,0,0,0.2)'}`
                        }}></div>

                        <div style={{ 
                          background: gradientBg, 
                          border: `1px solid ${borderColor}`,
                          borderRadius: '16px', 
                          padding: '20px',
                          boxShadow: '0 8px 32px rgba(0,0,0,0.03)'
                        }}>
                          {/* Header: Date & Velocity */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                                {mounted ? new Date(snap.timestamp).toLocaleDateString('vi-VN', { day: '2-digit', month: 'short', year: 'numeric' }) : '...'}
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                {mounted ? new Date(snap.timestamp).toLocaleTimeString('vi-VN', {hour: '2-digit', minute:'2-digit'}) : '...'}
                                {breakdown.daysDiff > 0 && ` • Cách chu kỳ trước ${breakdown.daysDiff} ngày`}
                              </div>
                            </div>
                            
                            {/* Delta Tích Lũy Ròng (Big Number) */}
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ 
                                fontSize: '1.4rem', fontWeight: 900, 
                                color: isPositive ? '#10b981' : isNegative ? '#e11d48' : 'var(--text-secondary)' 
                              }}>
                                {formatDelta(snap.deltaShortTerm || 0)}
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Tích lũy ròng (Dòng tiền)</div>
                            </div>
                          </div>

                          {/* Ghi chú */}
                          {snap.note && (
                            <div style={{ 
                              padding: '10px 15px', background: 'rgba(255,255,255,0.4)', borderRadius: '10px', 
                              borderLeft: `4px solid ${isPositive ? '#10b981' : isNegative ? '#e11d48' : 'var(--text-secondary)'}`,
                              marginBottom: '15px', fontStyle: 'italic', fontSize: '0.95rem', color: 'var(--text-primary)'
                            }}>
                              "{snap.note}"
                            </div>
                          )}

                          {/* Bóc Tách Dòng Tiền (Cashflow Breakdown) */}
                          {prevSnap && (
                            <div style={{ background: 'rgba(255,255,255,0.5)', borderRadius: '12px', padding: '15px', border: '1px solid rgba(255,255,255,0.5)', marginBottom: '15px' }}>
                              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-secondary)', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '5px', textTransform: 'uppercase' }}>
                                <Activity size={14} /> Bóc Tách Dòng Tiền ({breakdown.totalTxs} giao dịch)
                              </div>
                              
                              <div style={{ display: 'flex', gap: '15px', marginBottom: '15px' }}>
                                <div style={{ flex: 1, background: 'rgba(16,185,129,0.1)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(16,185,129,0.2)' }}>
                                  <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}><ArrowUpRight size={14}/> Tổng Thu</div>
                                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#059669' }}>{new Intl.NumberFormat('vi-VN').format(breakdown.totalIncome)} đ</div>
                                </div>
                                <div style={{ flex: 1, background: 'rgba(225,29,72,0.1)', padding: '10px', borderRadius: '8px', border: '1px solid rgba(225,29,72,0.2)' }}>
                                  <div style={{ fontSize: '0.8rem', color: '#be123c', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}><ArrowDownRight size={14}/> Tổng Chi</div>
                                  <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#be123c' }}>{new Intl.NumberFormat('vi-VN').format(breakdown.totalExpense)} đ</div>
                                </div>
                              </div>

                              {breakdown.totalTxs > 0 && (
                                <div style={{ maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
                                  {breakdown.incomes.length > 0 && (
                                    <div style={{ marginBottom: '15px' }}>
                                      <div style={{ fontSize: '0.8rem', color: '#059669', fontWeight: 800, marginBottom: '8px', textTransform: 'uppercase' }}>🟢 Các Khoản Thu ({breakdown.incomes.length}):</div>
                                      {breakdown.incomes.map((tx: any, idx: number) => (
                                        <div key={`inc-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 0', borderBottom: idx < breakdown.incomes.length - 1 ? '1px dashed rgba(16,185,129,0.2)' : 'none' }}>
                                          <div style={{ flex: 1, paddingRight: '15px' }}>
                                            <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 700 }}>{tx.category}</div>
                                            {tx.note && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>{tx.note}</div>}
                                          </div>
                                          <span style={{ fontSize: '1rem', fontWeight: 800, color: '#10b981', whiteSpace: 'nowrap' }}>
                                            +{new Intl.NumberFormat('vi-VN').format(tx.amount)} đ
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {breakdown.expenses.length > 0 && (
                                    <div>
                                      <div style={{ fontSize: '0.8rem', color: '#be123c', fontWeight: 800, marginBottom: '8px', textTransform: 'uppercase' }}>🔴 Các Khoản Chi ({breakdown.expenses.length}):</div>
                                      {breakdown.expenses.map((tx: any, idx: number) => (
                                        <div key={`exp-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 0', borderBottom: idx < breakdown.expenses.length - 1 ? '1px dashed rgba(225,29,72,0.2)' : 'none' }}>
                                          <div style={{ flex: 1, paddingRight: '15px' }}>
                                            <div style={{ fontSize: '0.95rem', color: 'var(--text-primary)', fontWeight: 700 }}>{tx.category}</div>
                                            {tx.note && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>{tx.note}</div>}
                                          </div>
                                          <span style={{ fontSize: '1rem', fontWeight: 800, color: '#e11d48', whiteSpace: 'nowrap' }}>
                                            -{new Intl.NumberFormat('vi-VN').format(tx.amount)} đ
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Footer: Snapshots Absolute Values */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))', gap: '10px', borderTop: '1px solid rgba(0,0,0,0.05)', paddingTop: '15px' }}>
                            <div>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Tiền mặt & Tích lũy đang có</div>
                              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>{new Intl.NumberFormat('vi-VN').format(snap.shortTermNetWorth || 0)} đ</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Tổng tài sản (kèm nợ)</div>
                              <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>{new Intl.NumberFormat('vi-VN').format(snap.netWorth || 0)} đ</div>
                            </div>
                          </div>

                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </section>
  );
}
