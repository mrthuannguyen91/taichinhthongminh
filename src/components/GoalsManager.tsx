'use client';

import { useState, useTransition } from 'react';
import { Goal, addGoal, fundGoal, deleteGoal } from '@/app/actions';
import { Target, Plus, Trash2, PartyPopper, ArrowUpCircle } from 'lucide-react';

export default function GoalsManager({ initialGoals }: { initialGoals: Goal[] }) {
  const [isPending, startTransition] = useTransition();
  const [showAddForm, setShowAddForm] = useState(false);
  const [fundGoalId, setFundGoalId] = useState<string | null>(null);
  const [fundAmount, setFundAmount] = useState<number | ''>('');

  // Form State
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState<number | ''>('');
  const [deadline, setDeadline] = useState('');
  const [icon, setIcon] = useState('✈️');

  const EMOJIS = ['✈️', '🚗', '🏠', '💻', '📱', '👶', '🎉', '🎁', '🎓', '💍'];

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(v);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount || !deadline) return;
    
    startTransition(async () => {
      await addGoal({ name, target_amount: Number(targetAmount), deadline, icon });
      setShowAddForm(false);
      setName('');
      setTargetAmount('');
      setDeadline('');
    });
  };

  const handleFund = (goalId: string) => {
    if (!fundAmount || Number(fundAmount) <= 0) return;
    startTransition(async () => {
      const res = await fundGoal(goalId, Number(fundAmount));
      if (!res.success && res.error) {
        alert(res.error);
      } else {
        setFundGoalId(null);
        setFundAmount('');
      }
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Bạn có chắc muốn xóa hũ mục tiêu này?')) {
      startTransition(async () => {
        await deleteGoal(id);
      });
    }
  };

  const calculateDaysLeft = (d: string) => {
    const diff = new Date(d).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', paddingBottom: '60px' }}>
      
      <div className="glass-card" style={{ padding: '20px', display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <Target size={32} color="var(--accent-cyan)" />
          <div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Quản trị Hũ Mục Tiêu</h2>
            <div className="text-secondary">Trích thặng dư từ Hồ Chứa để tự thưởng cho bản thân!</div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
          <Plus size={18} /> Thêm Hũ Mới
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddGoal} className="glass-card animate-fade-in" style={{ padding: '25px', display: 'flex', flexDirection: 'column', gap: '20px', border: '1px dashed var(--accent-cyan)' }}>
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>Tạo Hũ Mục Tiêu Mới</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '20px' }}>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Biểu tượng</label>
              <select className="input-field" value={icon} onChange={e => setIcon(e.target.value)} style={{ fontSize: '1.5rem' }}>
                {EMOJIS.map(e => <option key={e} value={e}>{e}</option>)}
              </select>
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Tên mục tiêu</label>
              <input className="input-field" value={name} onChange={e => setName(e.target.value)} placeholder="VD: Macbook Pro M4" required />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Số tiền đích (VNĐ)</label>
              <input type="number" inputMode="decimal" className="input-field" value={targetAmount} onChange={e => setTargetAmount(parseInt(e.target.value) || '')} placeholder="50000000" required />
            </div>
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label>Hạn chót</label>
              <input type="date" className="input-field" value={deadline} onChange={e => setDeadline(e.target.value)} required />
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <button type="submit" className="btn btn-primary" disabled={isPending}>
              {isPending ? 'Đang tạo...' : 'Lưu Hũ'}
            </button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '25px' }}>
        {initialGoals.map(goal => {
          const ratio = Math.min(100, (goal.current_amount / goal.target_amount) * 100);
          const isCompleted = goal.status === 'completed';
          const daysLeft = calculateDaysLeft(goal.deadline);

          return (
            <div key={goal.id} className="glass-card" style={{ padding: '25px', position: 'relative', overflow: 'hidden', border: isCompleted ? '1px solid var(--accent-green)' : '1px solid var(--border-color)' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
                <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
                  <div style={{ fontSize: '3rem', background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '16px', lineHeight: 1 }}>{goal.icon}</div>
                  <div>
                    <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '5px' }}>{goal.name}</h3>
                    <div className="text-secondary" style={{ fontSize: '0.85rem' }}>
                      {isCompleted ? '🎉 Đã hoàn thành!' : `⏳ Còn ${daysLeft} ngày`}
                    </div>
                  </div>
                </div>
                <button onClick={() => handleDelete(goal.id)} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <Trash2 size={18} />
                </button>
              </div>

              <div style={{ margin: '20px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '1.2rem', fontWeight: 800, color: isCompleted ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                    {formatMoney(goal.current_amount)} đ
                  </span>
                  <span className="text-secondary" style={{ fontWeight: 600 }}>/ {formatMoney(goal.target_amount)} đ</span>
                </div>
                <div style={{ width: '100%', height: '14px', background: 'rgba(0,0,0,0.2)', borderRadius: '7px', overflow: 'hidden', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)' }}>
                  <div style={{ 
                    width: `${ratio}%`, 
                    height: '100%', 
                    background: isCompleted ? 'var(--accent-green)' : 'linear-gradient(90deg, var(--accent-cyan), var(--accent-gold))',
                    transition: 'width 1s ease-out',
                    position: 'relative'
                  }}>
                    {ratio > 0 && ratio < 100 && (
                      <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: '20px', background: 'rgba(255,255,255,0.3)', filter: 'blur(2px)' }}></div>
                    )}
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.85rem', color: isCompleted ? 'var(--accent-green)' : 'var(--accent-cyan)', fontWeight: 800, marginTop: '5px' }}>
                  {ratio.toFixed(1)}%
                </div>
              </div>

              {!isCompleted && (
                <div style={{ marginTop: '20px', borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
                  {fundGoalId === goal.id ? (
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <input 
                        type="number" 
                        inputMode="decimal"
                        className="input-field" 
                        placeholder="Số tiền nạp..." 
                        value={fundAmount} 
                        onChange={e => setFundAmount(parseInt(e.target.value) || '')}
                        autoFocus
                      />
                      <button className="btn btn-primary" onClick={() => handleFund(goal.id)} disabled={isPending}>
                        Nạp
                      </button>
                      <button className="btn" onClick={() => setFundGoalId(null)}>Hủy</button>
                    </div>
                  ) : (
                    <button className="btn" style={{ width: '100%', background: 'rgba(123, 162, 194, 0.1)', color: 'var(--accent-cyan)', fontWeight: 700 }} onClick={() => setFundGoalId(goal.id)}>
                      <ArrowUpCircle size={18} /> Nạp Tiền
                    </button>
                  )}
                </div>
              )}
              
              {isCompleted && (
                <div style={{ marginTop: '20px', textAlign: 'center', color: 'var(--accent-green)', fontWeight: 800, padding: '10px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '12px' }}>
                  <PartyPopper size={20} style={{ display: 'inline', marginRight: '5px', verticalAlign: 'middle' }} /> MỤC TIÊU ĐẠT ĐƯỢC!
                </div>
              )}

            </div>
          );
        })}
      </div>

    </div>
  );
}
