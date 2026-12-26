'use client';

import { useState, useMemo, useEffect } from 'react';
import { Sparkles, CheckCircle2, CircleDashed, TrendingUp, CalendarDays } from 'lucide-react';
import { Transaction } from '@/app/actions';
import { generateIncomePredictions } from '@/lib/predictionEngine';

interface Props {
  transactions: Transaction[];
}

export default function GoodNewsRadar({ transactions }: Props) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { expectedList, totalExpected, totalReceived, totalRemaining } = useMemo(() => {
    const expectedList = generateIncomePredictions(transactions);
    
    let totalExpected = 0;
    let totalReceived = 0;
    let totalRemaining = 0;

    expectedList.forEach(item => {
      totalExpected += item.expectedAmount;
      totalReceived += item.receivedAmount;
      if (!item.isFullyReceived) {
        totalRemaining += Math.max(0, item.expectedAmount - item.receivedAmount);
      }
    });

    return { expectedList, totalExpected, totalReceived, totalRemaining };
  }, [transactions]);

  if (expectedList.length === 0) return null; // No history to predict

  const formatMoney = (val: number) => new Intl.NumberFormat('vi-VN').format(val) + ' đ';

  return (
    <div className="glass-card animate-fade-in-opacity" style={{ 
      marginTop: '10px', 
      marginBottom: '30px', 
      padding: '20px', 
      border: '2px solid rgba(16, 185, 129, 0.4)', 
      boxShadow: '0 0 20px rgba(16, 185, 129, 0.1)',
      background: 'linear-gradient(135deg, rgba(255,255,255,0.9), rgba(240, 253, 244, 0.9))'
    }}>
      <div 
        style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ background: '#10b981', padding: '8px', borderRadius: '50%', color: 'white', display: 'flex' }}>
            <Sparkles size={20} />
          </div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            RADAR TIN VUI
          </h2>
        </div>
        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#10b981' }}>
          Sắp về: +{formatMoney(totalRemaining)}
        </div>
      </div>

      {isExpanded && (
        <div style={{ marginTop: '20px', borderTop: '1px dashed rgba(16, 185, 129, 0.3)', paddingTop: '15px' }}>
          <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginBottom: '15px', fontWeight: 500 }}>
            🎉 <strong>Dựa trên lịch sử:</strong> Trong Tháng {mounted ? `${new Date().getMonth() + 1}/${new Date().getFullYear()}` : '...'}, anh có tiềm năng thu về tổng cộng <strong>{formatMoney(totalExpected)}</strong>. Đã nhận <strong>{formatMoney(totalReceived)}</strong>!
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {expectedList.map((item, idx) => {
              const isFullyReceived = item.isFullyReceived;
              const remaining = Math.max(0, item.expectedAmount - item.receivedAmount);
              
              return (
                <div key={idx} style={{ 
                  display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center',
                  background: 'rgba(255,255,255,0.6)', padding: '12px 15px', borderRadius: '12px',
                  border: isFullyReceived ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(123, 162, 194, 0.2)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {isFullyReceived ? <CheckCircle2 size={18} color="#10b981" /> : <CircleDashed size={18} color="#f59e0b" />}
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {item.category}
                        <span style={{ 
                          fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', background: 'var(--bg-secondary)',
                          color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px'
                        }}>
                          {item.frequency === 'Hàng tháng' ? <TrendingUp size={10} /> : <CalendarDays size={10} />}
                          AI: {item.confidence}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.sourceInfo}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {isFullyReceived ? (
                      <div style={{ fontWeight: 800, color: '#10b981' }}>Đã bỏ túi ✅</div>
                    ) : (
                      <>
                        <div style={{ fontWeight: 800, color: '#f59e0b' }}>Chờ nhận: +{formatMoney(remaining)}</div>
                        {item.receivedAmount > 0 && (
                          <div style={{ fontSize: '0.8rem', color: '#10b981' }}>(Đã nhận: {formatMoney(item.receivedAmount)})</div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
