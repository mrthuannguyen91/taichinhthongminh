'use client';

import { useState, useEffect, useRef, useTransition } from 'react';
import { Search, X, Loader2, Calendar, Tags, User, Hash } from 'lucide-react';
import { smartSearch } from '@/app/actions';
import { createPortal } from 'react-dom';

export default function GlobalSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [isPending, startTransition] = useTransition();
  const [results, setResults] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [mounted, setMounted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(true);
      }
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery('');
      setResults([]);
      setSummary(null);
    }
  }, [isOpen]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      if (query.trim()) {
        startTransition(async () => {
          const res = await smartSearch(query);
          setResults(res.transactions);
          setSummary(res.summary);
        });
      } else {
        setResults([]);
        setSummary(null);
      }
    }, 400);

    return () => clearTimeout(handler);
  }, [query]);

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const formatDate = (date: any) => {
    if (!date) return '';
    const d = date?.toDate ? date.toDate() : new Date(date);
    return d.toLocaleDateString('vi-VN');
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        style={{ 
          background: 'none', border: 'none', cursor: 'pointer', 
          color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', padding: '8px', borderRadius: '50%',
          transition: 'background 0.2s'
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,0,0,0.05)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
        title="Tìm kiếm (Ctrl + K)"
      >
        <Search size={22} />
      </button>

      {isOpen && mounted && createPortal(
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.4)', zIndex: 999999,
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          backdropFilter: 'blur(5px)', paddingTop: '10vh'
        }}
        onClick={() => setIsOpen(false)}
        >
          <div 
            className="glass-card animate-fade-in"
            style={{ 
              width: '90%', maxWidth: '650px', background: '#fff', 
              borderRadius: '20px', overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              display: 'flex', flexDirection: 'column', maxHeight: '80vh'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Search Input Area */}
            <div style={{ display: 'flex', alignItems: 'center', padding: '20px 24px', borderBottom: '1px solid var(--border-color)', position: 'relative' }}>
              <Search size={24} color="var(--text-secondary)" style={{ marginRight: '15px' }} />
              <input 
                ref={inputRef}
                type="text" 
                placeholder="VD: Lương tháng 7, Ăn uống > 500k, Mẹ..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ 
                  flex: 1, border: 'none', outline: 'none', fontSize: '1.2rem', 
                  fontWeight: 600, color: 'var(--text-primary)', background: 'transparent' 
                }}
              />
              {isPending && <Loader2 size={20} className="animate-spin" color="var(--accent-blue)" style={{ marginRight: '10px' }} />}
              <button 
                onClick={() => setIsOpen(false)}
                style={{ background: 'var(--bg-secondary)', border: 'none', borderRadius: '8px', padding: '5px 10px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                ESC
              </button>
            </div>

            {/* Results Area */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
              {!query.trim() ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                  <Search size={40} style={{ opacity: 0.2, margin: '0 auto 15px' }} />
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '5px' }}>Siêu Bộ Lọc AI Sẵn Sàng!</h3>
                  <p style={{ fontSize: '0.9rem', opacity: 0.8 }}>Thử gõ: "Tiền điện nước tháng trước", "Ăn nhậu &gt; 1tr"</p>
                </div>
              ) : results.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  
                  {/* Summary Dashboard */}
                  {summary && (
                    <div style={{ 
                      padding: '15px 20px', background: 'var(--bg-secondary)', borderRadius: '12px', 
                      display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', border: '1px solid var(--border-color)'
                    }}>
                      <div>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TÌM THẤY</span>
                        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}>{summary.count} giao dịch</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 600 }}>TỔNG CỘNG</span>
                        <div style={{ fontSize: '1.4rem', fontWeight: 900, color: summary.total >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
                          {formatMoney(summary.total)}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Transaction List */}
                  {results.map((tx: any) => (
                    <div key={tx.id} style={{ 
                      padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)', 
                      display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center',
                      background: 'var(--bg-primary)'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                          <span style={{ 
                            padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700,
                            background: tx.type === 'Thu' ? 'rgba(16, 185, 129, 0.1)' : tx.type === 'Chi' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                            color: tx.type === 'Thu' ? 'var(--accent-green)' : tx.type === 'Chi' ? 'var(--accent-red)' : 'var(--accent-blue)'
                          }}>
                            {tx.type}
                          </span>
                          <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500 }}>
                            <Calendar size={14} /> {formatDate(tx.date)}
                          </span>
                        </div>
                        
                        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '5px' }}>
                          {tx.category} {tx.note ? `- ${tx.note}` : ''}
                        </div>

                        {/* Semantic Tags */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          {tx.payees?.map((p: string) => (
                            <span key={p} style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '3px', fontWeight: 600 }}>
                              <User size={12} /> {p}
                            </span>
                          ))}
                          {tx.tags?.map((t: string) => (
                            <span key={t} style={{ fontSize: '0.75rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '2px', fontWeight: 600 }}>
                              <Hash size={12} /> {t}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: tx.type === 'Thu' ? 'var(--accent-green)' : tx.type === 'Chi' ? 'var(--accent-red)' : 'var(--text-primary)', whiteSpace: 'nowrap', paddingLeft: '15px' }}>
                        {tx.type === 'Thu' ? '+' : tx.type === 'Chi' ? '-' : ''}{formatMoney(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              ) : !isPending ? (
                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-secondary)' }}>
                  <p style={{ fontSize: '1rem', fontWeight: 600 }}>Không tìm thấy dữ liệu phù hợp.</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
