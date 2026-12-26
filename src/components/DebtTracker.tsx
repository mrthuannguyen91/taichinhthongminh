'use client';

import { useState, useTransition } from 'react';
import { settleDebt, createNewDebt, Account } from '@/app/actions';
import { HandCoins, Landmark, ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
  accounts: Account[];
}

export default function DebtTracker({ accounts }: Props) {
  const [isPending, startTransition] = useTransition();
  const [selectedDebt, setSelectedDebt] = useState<Account | null>(null);
  const [amount, setAmount] = useState<number | ''>('');
  const [targetAccount, setTargetAccount] = useState<string>('');
  const [message, setMessage] = useState('');

  // Create new debt state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newDebtType, setNewDebtType] = useState<'Dự thu' | 'Dự kiến chi'>('Dự thu');
  const [newDebtName, setNewDebtName] = useState('');
  const [newDebtAmount, setNewDebtAmount] = useState<number | ''>('');
  const [newDebtAccount, setNewDebtAccount] = useState('');

  // Lọc tài khoản Nợ (Phải trả) và Phải thu
  const receivables = accounts.filter(a => a.type === 'Dự thu' && Math.abs(a.balance) > 0);
  const payables = accounts.filter(a => a.type === 'Dự kiến chi' && Math.abs(a.balance) > 0);
  const cashAccounts = accounts.filter(a => a.type === 'Khả dụng');

  const formatMoney = (val: number) => new Intl.NumberFormat('vi-VN').format(val) + ' đ';

  const handleSettle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDebt || !amount || amount <= 0 || !targetAccount) {
      setMessage('Vui lòng nhập đầy đủ số tiền và ví thanh toán.');
      return;
    }
    
    if (amount > Math.abs(selectedDebt.balance)) {
      setMessage('Số tiền vượt quá dư nợ hiện tại!');
      return;
    }

    setMessage('');
    startTransition(async () => {
      const catName = selectedDebt.type === 'Dự thu' ? 'Thu nhập khác' : 'Trả nợ';
      const res = await settleDebt(selectedDebt.id, targetAccount, Number(amount), selectedDebt.type, catName);
      
      if (res.success) {
        setMessage('✅ Thanh toán thành công!');
        setSelectedDebt(null);
        setAmount('');
      } else {
        setMessage(`❌ Lỗi: ${res.error}`);
      }
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDebtName || !newDebtAmount || !newDebtAccount) {
      setMessage('Vui lòng nhập đầy đủ thông tin.');
      return;
    }
    setMessage('');
    startTransition(async () => {
      const res = await createNewDebt(newDebtName, newDebtType, Number(newDebtAmount), newDebtAccount, '');
      if (res.success) {
        setIsCreateModalOpen(false);
        setNewDebtName('');
        setNewDebtAmount('');
      } else {
        setMessage('❌ Lỗi khi tạo khoản nợ mới.');
      }
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button 
          className="btn btn-primary" 
          onClick={() => { setIsCreateModalOpen(true); setMessage(''); setNewDebtAccount(cashAccounts[0]?.id || ''); }}
          style={{ padding: '12px 20px', borderRadius: '12px', fontWeight: 700 }}
        >
          + Tạo khoản Nợ / Vay mới
        </button>
      </div>

      {/* KHU VỰC PHẢI THU (TÀI SẢN) */}
      <section className="glass-card" style={{ padding: '30px', borderTop: '4px solid #10b981' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: '#10b981' }}>
          <HandCoins size={24} /> Tiền Người Ta Nợ Mình (Phải Thu)
        </h2>
        {receivables.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)' }}>Không có khoản phải thu nào.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {receivables.map(acc => (
              <div key={acc.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.6)', padding: '15px', borderRadius: '12px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{acc.name}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{acc.note || 'Khoản dự thu'}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ fontWeight: 800, color: '#10b981', fontSize: '1.2rem' }}>{formatMoney(Math.abs(acc.balance))}</div>
                  <button 
                    className="btn" 
                    style={{ background: '#10b981', color: 'white', padding: '8px 15px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => { setSelectedDebt(acc); setAmount(Math.abs(acc.balance)); setTargetAccount(cashAccounts[0]?.id); }}
                  >
                    Thu nợ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* KHU VỰC PHẢI TRẢ (NỢ) */}
      <section className="glass-card" style={{ padding: '30px', borderTop: '4px solid #ff6347' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: '#ff6347' }}>
          <Landmark size={24} /> Tiền Mình Nợ Người Ta (Phải Trả)
        </h2>
        {payables.length === 0 ? (
          <div style={{ color: 'var(--text-secondary)' }}>Bạn không có khoản nợ nào. Tuyệt vời!</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {payables.map(acc => (
              <div key={acc.id} style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.6)', padding: '15px', borderRadius: '12px' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{acc.name}</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{acc.note || 'Khoản dự chi'}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                  <div style={{ fontWeight: 800, color: '#ff6347', fontSize: '1.2rem' }}>{formatMoney(Math.abs(acc.balance))}</div>
                  <button 
                    className="btn" 
                    style={{ background: '#ff6347', color: 'white', padding: '8px 15px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => { setSelectedDebt(acc); setAmount(Math.abs(acc.balance)); setTargetAccount(cashAccounts[0]?.id); }}
                  >
                    Trả nợ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MODAL THANH TOÁN */}
      {selectedDebt && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-card animate-fade-in-opacity" style={{ padding: '30px', width: '90%', maxWidth: '500px', maxHeight: '85dvh', overflowY: 'auto', position: 'relative' }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)' }}>
              {selectedDebt.type === 'Dự thu' ? 'Thu Tiền Về' : 'Thanh Toán Nợ'}
            </h3>
            
            <form onSubmit={handleSettle} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div className="input-group">
                <label>Khoản mục</label>
                <div style={{ padding: '10px', background: 'rgba(0,0,0,0.05)', borderRadius: '8px', fontWeight: 600 }}>
                  {selectedDebt.name} (Dư nợ: {formatMoney(Math.abs(selectedDebt.balance))})
                </div>
              </div>

              <div className="input-group">
                <label>Số tiền</label>
                <input 
                  type="number" 
                  inputMode="decimal"
                  className="input-field" 
                  value={amount}
                  onChange={e => setAmount(Number(e.target.value))}
                  max={Math.abs(selectedDebt.balance)}
                  required
                />
              </div>

              <div className="input-group">
                <label>{selectedDebt.type === 'Dự thu' ? 'Tiền nhận vào ví' : 'Trích tiền từ ví'}</label>
                <select 
                  className="input-field" 
                  value={targetAccount}
                  onChange={e => setTargetAccount(e.target.value)}
                  required
                >
                  <option value="">-- Chọn Ví --</option>
                  {cashAccounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
                  ))}
                </select>
              </div>

              {message && (
                <div style={{ color: message.includes('✅') ? '#10b981' : '#ff6347', fontWeight: 600 }}>{message}</div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '12px' }} disabled={isPending}>
                  {isPending ? 'Đang xử lý...' : 'Xác nhận'}
                </button>
                <button type="button" className="btn" style={{ padding: '12px', background: 'rgba(0,0,0,0.1)' }} onClick={() => setSelectedDebt(null)}>
                  Hủy bỏ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL TẠO MỚI */}
      {isCreateModalOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
          <div className="glass-card animate-fade-in-opacity" style={{ padding: '30px', width: '90%', maxWidth: '500px', maxHeight: '85dvh', overflowY: 'auto', position: 'relative' }}>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)' }}>
              Tạo Khoản Vay / Nợ Mới
            </h3>
            
            <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  type="button"
                  onClick={() => setNewDebtType('Dự thu')}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: newDebtType === 'Dự thu' ? '#10b981' : 'rgba(0,0,0,0.05)', color: newDebtType === 'Dự thu' ? '#fff' : 'var(--text-secondary)', fontWeight: 700 }}
                >
                  Cho người ta vay (Dự thu)
                </button>
                <button 
                  type="button"
                  onClick={() => setNewDebtType('Dự kiến chi')}
                  style={{ flex: 1, padding: '10px', borderRadius: '8px', border: 'none', background: newDebtType === 'Dự kiến chi' ? '#ff6347' : 'rgba(0,0,0,0.05)', color: newDebtType === 'Dự kiến chi' ? '#fff' : 'var(--text-secondary)', fontWeight: 700 }}
                >
                  Mượn nợ người ta (Dự chi)
                </button>
              </div>

              <div className="input-group">
                <label>Tên người vay / Chủ nợ</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={newDebtName}
                  onChange={e => setNewDebtName(e.target.value)}
                  placeholder="VD: Anh Tùng mượn, Tiền mua xe..."
                  required
                />
              </div>

              <div className="input-group">
                <label>Số tiền ban đầu</label>
                <input 
                  type="number" 
                  inputMode="decimal"
                  className="input-field" 
                  value={newDebtAmount}
                  onChange={e => setNewDebtAmount(Number(e.target.value))}
                  required
                />
              </div>

              <div className="input-group">
                <label>{newDebtType === 'Dự thu' ? 'Trích tiền từ ví' : 'Tiền nhận vào ví'}</label>
                <select 
                  className="input-field" 
                  value={newDebtAccount}
                  onChange={e => setNewDebtAccount(e.target.value)}
                  required
                >
                  <option value="">-- Chọn Ví --</option>
                  {cashAccounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
                  ))}
                </select>
              </div>

              {message && (
                <div style={{ color: message.includes('✅') ? '#10b981' : '#ff6347', fontWeight: 600 }}>{message}</div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1, padding: '12px' }} disabled={isPending}>
                  {isPending ? 'Đang xử lý...' : 'Tạo khoản mới'}
                </button>
                <button type="button" className="btn" style={{ padding: '12px', background: 'rgba(0,0,0,0.1)' }} onClick={() => setIsCreateModalOpen(false)}>
                  Hủy bỏ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
