'use client';

import { useState, useTransition } from 'react';
import { payCarDebt } from '@/app/actions';
import { Account } from '@/app/actions';

export default function CarPaymentForm({ currentDebt, accounts, maxAmount }: { currentDebt: number, accounts: Account[], maxAmount: number }) {
  const [amountInput, setAmountInput] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>(accounts[0]?.id || '');
  const [isPending, startTransition] = useTransition();

  const handlePay = () => {
    const val = parseInt(amountInput.replace(/[^0-9]/g, ''), 10);
    if (!val || isNaN(val)) return;

    startTransition(async () => {
      await payCarDebt(selectedAccountId, val);
      setAmountInput('');
    });
  };

  const val = parseInt(amountInput.replace(/[^0-9]/g, ''), 10) || 0;
  const principal = val / 1.05;
  const penalty = val - principal;
  const simulated = currentDebt - principal;

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v);

  return (
    <div>
      <h3 style={{ fontSize: '1.2rem', marginBottom: '15px' }}>Giả lập & Trả nợ thực tế</h3>
      <div className="input-group">
        <label>Số tiền muốn tất toán (VNĐ)</label>
        <input 
          type="text" 
          className="input-field" 
          placeholder="Nhập số tiền..."
          value={amountInput}
          onChange={(e) => {
            const raw = e.target.value.replace(/[^0-9]/g, '');
            if (raw) setAmountInput(new Intl.NumberFormat('en-US').format(parseInt(raw, 10)));
            else setAmountInput('');
          }}
          disabled={isPending}
        />
      </div>
      <div className="input-group">
        <label>Nguồn tiền (Thẻ/Ví Khả dụng hoặc Tích lũy)</label>
        <select 
          className="input-field" 
          value={selectedAccountId} 
          onChange={e => setSelectedAccountId(e.target.value)}
          disabled={isPending}
        >
          {accounts.map(a => (
            <option key={a.id} value={a.id}>{a.name} ({formatMoney(a.balance)})</option>
          ))}
        </select>
      </div>

      {val > 0 && (
        <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="text-secondary">Tổng tiền xuất từ Hồ chứa (X):</span>
            <span style={{ fontWeight: 600 }}>{formatMoney(val)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="text-secondary">Tiền phí phạt 5%:</span>
            <span className="text-red">{formatMoney(penalty)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
            <span className="text-secondary">Số dư nợ gốc thực giảm (P):</span>
            <span className="text-green">{formatMoney(principal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontWeight: 600 }}>Dư nợ sau khi trả:</span>
            <span className="text-gradient" style={{ fontWeight: 800 }}>{formatMoney(simulated)}</span>
          </div>
        </div>
      )}

      <button 
        className="btn btn-primary" 
        style={{ width: '100%', marginTop: '20px' }}
        onClick={handlePay}
        disabled={isPending || val <= 0}
      >
        {isPending ? 'Đang xử lý...' : 'Xác nhận Trả nợ'}
      </button>
    </div>
  );
}
