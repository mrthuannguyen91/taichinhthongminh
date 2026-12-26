'use client';

import { useState, useTransition, useEffect } from 'react';
import { addTransaction, deleteTransaction, Account } from '@/app/actions';
import SearchableSelect from './SearchableSelect';
import { Save, Trash2, Edit2, Plus, ArrowRightLeft, ArrowDown, ArrowUp } from 'lucide-react';

interface LedgerManagerProps {
  transactions: any[];
  accounts: Account[];
  budgets?: Record<string, number>;
  customCategories?: string[];
}

export default function LedgerManager({ transactions, accounts, budgets = {}, customCategories = [] }: LedgerManagerProps) {
  const [isPending, startTransition] = useTransition();
  const [isProcessing, setIsProcessing] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [message, setMessage] = useState('');
  
  // Form State
  const [type, setType] = useState('Chi');
  const [amount, setAmount] = useState<number | ''>('');
  const [category, setCategory] = useState('Ăn uống');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [targetAccountId, setTargetAccountId] = useState(accounts.length > 1 ? accounts[1].id : '');
  const [note, setNote] = useState('');

  const toLocalISOString = (d: Date) => {
    const tzoffset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - tzoffset).toISOString().slice(0, 16);
  };
  
  const [dateStr, setDateStr] = useState(toLocalISOString(new Date()));

  const accountMap = accounts.reduce((acc, a) => ({ ...acc, [a.id]: a.name }), {} as Record<string, string>);

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const budgetCategories = Object.keys(budgets).length > 0 ? Object.keys(budgets) : ["Ăn uống", "Cà phê", "Xăng xe/Đi lại", "Gia đình", "Ngoại giao", "Trả nợ"];

  const catOptions = {
    'Thu': Array.from(new Set([...customCategories, "Lương cơ bản", "Lương SXĐ bổ sung", "Lương ATĐ", "Thưởng Lễ/Tết", "Quyết toán công trình SCL", "Khác"])),
    'Chi': Array.from(new Set([...customCategories, ...budgetCategories, "Chi phí khác"])),
    'Chuyển khoản': ["Chuyển tiền nội bộ"]
  };

  const handleTypeChange = (newType: string) => {
    setType(newType);
    setCategory(catOptions[newType as keyof typeof catOptions][0]);
  };

  const handleFillForm = (tx: any) => {
    setType(tx.type);
    setAmount(tx.amount);
    setCategory(tx.category);
    setAccountId(tx.account_id);
    if (tx.target_account_id) setTargetAccountId(tx.target_account_id);
    setNote(tx.note || '');
    if (tx.date) {
      setDateStr(toLocalISOString(new Date(tx.date)));
    } else {
      setDateStr(toLocalISOString(new Date()));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || amount <= 0) {
      setMessage('❌ Số tiền phải lớn hơn 0');
      return;
    }
    if (type === 'Chuyển khoản' && accountId === targetAccountId) {
      setMessage('❌ Ví nguồn và ví đích không được giống nhau');
      return;
    }

    setIsProcessing(true);
    setMessage('');
    
    startTransition(async () => {
      try {
        const res = await addTransaction({
          type,
          amount: Number(amount),
          category,
          account_id: accountId,
          target_account_id: type === 'Chuyển khoản' ? targetAccountId : undefined,
          note,
          date: new Date(dateStr)
        });
        if (res.success) {
          setMessage('✅ Đã lưu giao dịch thành công!');
          setAmount('');
          setNote('');
        }
      } catch (error) {
        setMessage(`❌ Lỗi: ${error}`);
      } finally {
        setIsProcessing(false);
      }
    });
  };

  const handleDelete = async (txId: string) => {
    if (confirm('CẢNH BÁO: Hành động này sẽ XÓA giao dịch và HOÀN TRẢ lại số tiền vào ví ban đầu. Bạn có chắc chắn?')) {
      setIsProcessing(true);
      setMessage('');
      startTransition(async () => {
        try {
          const res = await deleteTransaction(txId);
          if (res.success) {
            setMessage('✅ Đã xóa và hoàn trả tiền thành công!');
          }
        } catch (error) {
          setMessage(`❌ Lỗi khi xóa: ${error}`);
        } finally {
          setIsProcessing(false);
        }
      });
    }
  };

  const handleEdit = (tx: any) => {
    if (confirm('Để sửa giao dịch an toàn nhất: Hệ thống sẽ tự động XÓA giao dịch cũ (hoàn lại tiền vào ví), và điền thông tin lên Form. Bạn có đồng ý?')) {
      handleDelete(tx.id);
      handleFillForm(tx);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '40px', alignItems: 'start' }}>
      
      {/* FORM NHẬP LIỆU */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)' }}>
          <Plus size={24} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle', color: 'var(--accent-cyan)' }}/> Thêm Giao Dịch
        </h2>

        {message && (
          <div style={{ padding: '16px', borderRadius: '12px', marginBottom: '20px', background: message.includes('✅') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: message.includes('✅') ? 'var(--text-green)' : 'var(--text-red)', border: `1px solid ${message.includes('✅') ? 'var(--text-green)' : 'var(--text-red)'}` }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* LOẠI GIAO DỊCH */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', background: 'rgba(245, 158, 11, 0.05)', padding: '5px', borderRadius: '12px' }}>
            {['Chi', 'Thu', 'Chuyển khoản'].map(t => (
              <button
                key={t}
                type="button"
                onClick={() => handleTypeChange(t)}
                style={{
                  flex: 1, padding: '10px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '1rem',
                  background: type === t 
                    ? (t === 'Thu' ? 'var(--accent-green)' : t === 'Chi' ? 'var(--accent-red)' : 'var(--accent-cyan)') 
                    : 'transparent',
                  color: type === t ? '#fff' : 'var(--text-secondary)',
                  transition: 'all 0.2s'
                }}
              >
                {t === 'Thu' && <ArrowDown size={16} style={{display: 'inline', marginRight: '5px'}}/>}
                {t === 'Chi' && <ArrowUp size={16} style={{display: 'inline', marginRight: '5px'}}/>}
                {t === 'Chuyển khoản' && <ArrowRightLeft size={16} style={{display: 'inline', marginRight: '5px'}}/>}
                {t}
              </button>
            ))}
          </div>

          <div className="input-group" style={{ marginBottom: '0' }}>
            <label>Số tiền (VNĐ)</label>
            <input 
              type="text" 
              inputMode="decimal"
              className="input-field" 
              value={amount ? new Intl.NumberFormat('en-US').format(amount) : ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, '');
                setAmount(raw ? parseInt(raw, 10) : '');
              }}
              placeholder="0"
              required
              style={{ fontSize: '1.5rem', color: type === 'Thu' ? 'var(--text-green)' : 'var(--text-red)' }}
            />
          </div>

          <div className="mobile-stack" style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
            <div className="input-group" style={{ flex: 1, marginBottom: '0' }}>
              <label>{type === 'Chuyển khoản' ? 'Từ Ví' : 'Ví / Tài Khoản'}</label>
              <SearchableSelect 
                options={accounts.map(a => ({id: a.id, name: a.name}))}
                value={accountId} 
                onChange={val => setAccountId(val)} 
              />
            </div>

            {type === 'Chuyển khoản' && (
              <div className="input-group" style={{ flex: 1, marginBottom: '0' }}>
                <label>Đến Ví</label>
                <SearchableSelect 
                  options={accounts.map(a => ({id: a.id, name: a.name}))}
                  value={targetAccountId} 
                  onChange={val => setTargetAccountId(val)} 
                />
              </div>
            )}
          </div>

          <div className="input-group" style={{ marginBottom: '0' }}>
            <label>Hạng mục</label>
            <SearchableSelect 
              options={catOptions[type as keyof typeof catOptions].map(c => ({id: c, name: c}))}
              value={category} 
              onChange={val => setCategory(val)} 
            />
          </div>

          <div className="input-group" style={{ marginBottom: '0' }}>
            <label>Ghi chú chi tiết</label>
            <input 
              type="text" 
              className="input-field" 
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tùy chọn..."
            />
          </div>

          <div className="input-group" style={{ marginBottom: '0' }}>
            <label>Thời gian giao dịch</label>
            <input 
              type="datetime-local" 
              className="input-field" 
              value={mounted ? dateStr : ''}
              onChange={(e) => setDateStr(e.target.value)}
              required
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={isPending || isProcessing}
            style={{ marginTop: '10px', padding: '16px' }}
          >
            {(isPending || isProcessing) ? 'Đang xử lý...' : <><Save size={20} /> Lưu Giao Dịch</>}
          </button>
        </form>
      </div>

      {/* LỊCH SỬ GIAO DỊCH */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)' }}>
          Lịch Sử Giao Dịch
        </h2>
        <p className="text-secondary" style={{ marginBottom: '20px' }}>50 giao dịch gần nhất</p>
        
        <div className="data-table-container" style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {transactions.map(tx => {
            const accName = accountMap[tx.account_id] || 'N/A';
            const targetAccName = accountMap[tx.target_account_id] || 'N/A';
            const isThu = tx.type === 'Thu';
            const isChuyen = tx.type === 'Chuyển khoản';
            const color = isThu ? 'var(--text-green)' : isChuyen ? 'var(--accent-cyan)' : 'var(--text-red)';
            const sign = isThu ? '+' : isChuyen ? '' : '-';
            const dateObj = new Date(tx.date);
            
            return (
              <div key={tx.id} style={{ padding: '16px', borderRadius: '12px', background: 'rgba(255,255,255,0.5)', border: '1px solid rgba(245, 158, 11, 0.2)', transition: 'all 0.2s' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                    {tx.category} 
                    {isChuyen && <span style={{fontSize: '0.9rem', fontWeight: 500, color: 'var(--text-secondary)'}}> ({accName} ➔ {targetAccName})</span>}
                    {tx.action_type === 'valuation' && <span style={{fontSize: '0.75rem', background: 'var(--bg-main)', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px', border: '1px solid var(--border-highlight)', color: 'var(--accent-gold)'}}>Đánh giá lại (Ảo)</span>}
                    {tx.action_type === 'liability_fee' && <span style={{fontSize: '0.75rem', background: 'var(--bg-main)', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px', border: '1px solid var(--accent-red)', color: 'var(--accent-red)'}}>Phát sinh nợ</span>}
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 800, color }}>
                    {sign}{formatMoney(tx.amount)}
                  </div>
                </div>

                {/* Badges for Tags and Payees */}
                {((tx.tags && tx.tags.length > 0) || (tx.payees && tx.payees.length > 0)) && (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' }}>
                    {tx.payees?.map((p: string) => (
                      <span key={`p-${p}`} style={{ fontSize: '0.8rem', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                        @{p}
                      </span>
                    ))}
                    {tx.tags?.map((t: string) => (
                      <span key={`t-${t}`} style={{ fontSize: '0.8rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-green)', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
                
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {mounted ? `${dateObj.toLocaleDateString('vi-VN')} ${dateObj.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}` : '...'} {!isChuyen && `• ${accName}`}
                    </div>
                    {tx.note && <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginTop: '4px' }}>"{tx.note}"</div>}
                    {tx.balance_after_source !== undefined && tx.balance_after_source !== null && (
                      <div style={{ fontSize: '0.8rem', color: 'var(--accent-cyan)', fontWeight: 600, marginTop: '4px' }}>
                        Dư nợ/Số dư sau chốt: {formatMoney(tx.balance_after_source)}
                      </div>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => handleEdit(tx)} style={{ background: 'rgba(123, 162, 194, 0.1)', borderRadius: '8px', border: 'none', color: 'var(--accent-cyan)', cursor: 'pointer', padding: '12px' }} title="Sửa (Xóa hoàn tiền & Tạo lại)">
                      <Edit2 size={20} />
                    </button>
                    <button onClick={() => handleDelete(tx.id)} style={{ background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', border: 'none', color: 'var(--text-red)', cursor: 'pointer', padding: '12px' }} title="Xóa và Hoàn Tiền">
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          
          {transactions.length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '20px' }}>
              Chưa có giao dịch nào.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
