'use client';

import { useState, useTransition, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { addTransaction, updateBalance, Account, generateAITags } from '@/app/actions';
import { analyzeTransactionNLP } from '@/lib/nlpEngine';
import { Plus, Minus, Loader2, X, Save, Clock, Sparkles } from 'lucide-react';
import SearchableSelect from './SearchableSelect';

export default function WalletCard({ account, budgets = {}, allAccounts = [], lastTxDate, customCategories = [] }: { account: Account, budgets?: Record<string, number>, allAccounts?: Account[], lastTxDate?: any, customCategories?: string[] }) {
  const [amountInput, setAmountInput] = useState<string>('');
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);
  // NLP State
  const [nlpTags, setNlpTags] = useState<string[]>([]);
  const [nlpPayees, setNlpPayees] = useState<string[]>([]);
  const [dismissedTags, setDismissedTags] = useState<Set<string>>(new Set());
  const [dismissedPayees, setDismissedPayees] = useState<Set<string>>(new Set());
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const isLiquid = account.type === 'Khả dụng';
  const isAsset = account.type === 'Tích lũy';
  const isLiability = account.type === 'Dự kiến chi';

  useEffect(() => {
    setMounted(true);
  }, []);

  const [showModal, setShowModal] = useState(false);
  const [modalAction, setModalAction] = useState<string>('Chi');
  const [modalAmount, setModalAmount] = useState<string>('');
  
  const isShopee = account.name.toLowerCase().includes('shopee tổng');
  const [shopeeLimit, setShopeeLimit] = useState<string>('21,000,000');
  const [shopeeAvailable, setShopeeAvailable] = useState<string>('');

  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');

  const budgetCategories = Object.keys(budgets).length > 0 ? Object.keys(budgets) : ["Ăn uống", "Cà phê", "Xăng xe/Đi lại", "Gia đình", "Ngoại giao", "Trả nợ"];
  const catOptions: Record<string, string[]> = {
    'Thu': Array.from(new Set([...customCategories, "Lương cơ bản", "Lương SXĐ bổ sung", "Lương ATĐ", "Thưởng Lễ/Tết", "Quyết toán công trình SCL", "Khác"])),
    'Chi': Array.from(new Set([...customCategories, ...budgetCategories, "Chi phí khác"])),
    'Chuyển khoản': ["Chuyển tiền nội bộ"]
  };

  let actions = [];
  if (isLiquid) {
    actions = [
      { id: 'Chi', label: 'Chi Tiền', color: 'var(--accent-red)' },
      { id: 'Thu', label: 'Thu Tiền', color: 'var(--accent-green)' },
      { id: 'Chuyển khoản', label: 'Chuyển Khoản', color: 'var(--accent-cyan)' }
    ];
  } else if (isAsset) {
    actions = [
      { id: 'Cập nhật', label: 'Chốt Số', color: 'var(--accent-gold)' },
      { id: 'Mua', label: 'Mua / Nạp', color: 'var(--accent-green)' },
      { id: 'Bán', label: 'Bán / Rút', color: 'var(--accent-red)' }
    ];
  } else if (isLiability) {
    actions = [
      { id: 'Cập nhật', label: 'Chốt Nợ', color: 'var(--accent-gold)' },
      { id: 'Trả', label: 'Trả Nợ', color: 'var(--accent-green)' },
      { id: 'Vay', label: 'Vay Thêm', color: 'var(--accent-red)' }
    ];
  } else {
    actions = [
      { id: 'Cập nhật', label: 'Cập Nhật Số', color: 'var(--accent-gold)' }
    ];
  }

  const evaluateMath = (expr: string): number => {
    if (!expr) return 0;
    try {
      const sanitized = expr.replace(/,/g, '');
      if (!/^[0-9+\-*/().\s]*$/.test(sanitized)) return 0;
      const result = new Function(`return ${sanitized}`)();
      return isNaN(result) || !isFinite(result) ? 0 : Math.round(result);
    } catch {
      return 0;
    }
  };

  useEffect(() => {
    if (!note.trim()) {
      setNlpTags([]);
      setNlpPayees([]);
      setIsAnalyzing(false);
      return;
    }

    setIsAnalyzing(true);
    const timer = setTimeout(async () => {
      try {
        const fallbackCat = modalAction === 'Thu' ? 'Khoản Thu' : 'Khoản Chi';
        const result = await generateAITags(note, category || fallbackCat, modalAction);
        
        const filteredTags = result.tags.filter((t: string) => !dismissedTags.has(t));
        const filteredPayees = result.payees.filter((p: string) => !dismissedPayees.has(p));

        setNlpTags(filteredTags);
        setNlpPayees(filteredPayees);
      } catch (e) {
        console.error(e);
      } finally {
        setIsAnalyzing(false);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [note, modalAction, category, dismissedTags, dismissedPayees]);

  const extractSemanticTags = () => {
    return { tags: nlpTags, payees: nlpPayees };
  };

  const handleOpenModal = () => {
    setModalAction(actions[0].id);
    setModalAmount('');
    if (isLiquid) setCategory(catOptions['Chi'][0]);
    setNote('');
    
    const otherAccount = allAccounts.find(a => a.id !== account.id && a.type === 'Khả dụng');
    setTargetAccountId(otherAccount ? otherAccount.id : '');
    
    setShowModal(true);
  };

  const handleSaveTransaction = () => {
    const val = evaluateMath(modalAmount);
    if (isNaN(val) || (modalAction !== 'Cập nhật' && val <= 0)) return;

    startTransition(async () => {
      let finalCategory = category;
      let actionType: 'cashflow' | 'transfer' | 'valuation' | 'liability_fee' = 'cashflow';
      let isRealized = true;

      if (modalAction === 'Cập nhật') {
        const change = val - account.balance;
        if (change !== 0) {
          isRealized = false;
          if (isAsset) {
            finalCategory = change > 0 ? 'Lãi / Tăng giá trị' : 'Lỗ / Giảm giá trị';
            actionType = 'valuation';
          } else if (isLiability) {
            finalCategory = change > 0 ? 'Phát sinh nợ (phạt/lãi)' : 'Giảm nợ (được xóa)';
            actionType = 'liability_fee';
          } else if (account.type === 'Dự thu') {
            finalCategory = change > 0 ? 'Lãi cho vay' : 'Mất vốn / Xóa nợ';
            actionType = 'valuation';
          } else {
            finalCategory = 'Điều chỉnh số dư';
            actionType = 'cashflow';
            isRealized = true; // Cash adjustment is real
          }
          await updateBalance(account.id, change, note || 'Điều chỉnh chênh lệch', actionType, isRealized, finalCategory);
        }
      } 
      else if (['Mua', 'Trả', 'Cho vay'].includes(modalAction)) {
        if (modalAction === 'Mua') finalCategory = 'Mua Tài Sản / Đầu tư';
        else if (modalAction === 'Trả') finalCategory = 'Thanh toán nợ';
        else if (modalAction === 'Cho vay') finalCategory = 'Cho vay / Ứng vốn';
        
        await addTransaction({
          type: 'Chuyển khoản',
          amount: val,
          category: finalCategory,
          account_id: targetAccountId,
          target_account_id: account.id,
          note,
          date: new Date(),
          action_type: 'transfer',
          is_realized: true,
          ...extractSemanticTags()
        });
      }
      else if (['Bán', 'Vay', 'Thu nợ'].includes(modalAction)) {
        if (modalAction === 'Bán') finalCategory = 'Bán Tài Sản / Thu hồi vốn';
        else if (modalAction === 'Vay') finalCategory = 'Vay mượn thêm';
        else if (modalAction === 'Thu nợ') finalCategory = 'Thu hồi nợ';

        await addTransaction({
          type: 'Chuyển khoản',
          amount: val,
          category: finalCategory,
          account_id: account.id,
          target_account_id: targetAccountId,
          note,
          date: new Date(),
          action_type: 'transfer',
          is_realized: true,
          ...extractSemanticTags()
        });
      }
      else {
        await addTransaction({
          type: modalAction,
          amount: val,
          category,
          account_id: account.id,
          target_account_id: modalAction === 'Chuyển khoản' ? targetAccountId : undefined,
          note,
          date: new Date(),
          action_type: modalAction === 'Chuyển khoản' ? 'transfer' : 'cashflow',
          is_realized: true,
          ...extractSemanticTags()
        });
      }
      // Reset NLP state
      setNlpTags([]);
      setNlpPayees([]);
      setDismissedTags(new Set());
      setDismissedPayees(new Set());
      setShowModal(false);
    });
  };

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const formatTimeAgo = (dateStr: any) => {
    if (!dateStr) return 'Chưa có GD';
    if (typeof dateStr === 'object') return 'Lỗi Data';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'Invalid Date';
    
    // Yêu cầu: ghi chi tiết thời gian, ví dụ: 19:30, 23/08/2026
    const timeStr = date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const dateFormatted = date.toLocaleDateString('vi-VN');
    return `${timeStr} - ${dateFormatted}`;
  };

  return (
    <div 
      className="glass-card hover-glow" 
      style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', position: 'relative', cursor: 'pointer' }}
      onClick={handleOpenModal}
    >
      {isPending && (
        <div style={{ position: 'absolute', top: 15, right: 15, color: 'var(--accent-red)' }}>
          <Loader2 className="animate-spin" size={22} />
        </div>
      )}
      
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '5px' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-secondary)' }}>{account.name}</h3>
        </div>
        
        <div style={{ fontSize: '1.6rem', fontWeight: 900, marginBottom: '10px', color: 'var(--text-primary)' }}>
          {formatMoney(account.balance)}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Plus size={16} /> Nhấn để Ghi chép
        </div>
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '3px', opacity: 0.7 }}>
          <Clock size={12} /> {mounted ? formatTimeAgo(lastTxDate) : 'Đang tải...'}
        </div>
      </div>

      {showModal && mounted && createPortal(
        <div 
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.5)', zIndex: 99999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(5px)'
          }}
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <div className="glass-card" style={{ 
            width: '90%', maxWidth: '400px', maxHeight: '85dvh', overflowY: 'auto',
            padding: 'clamp(15px, 5vw, 30px)', 
            borderRadius: '20px', position: 'relative',
            background: '#fff'
          }}>
            <button 
              onClick={() => setShowModal(false)}
              style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}
            >
              <X size={24} />
            </button>

            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '20px', textAlign: 'center' }}>
              Quản Lý Giao Dịch
            </h3>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
              {actions.map(act => (
                <button 
                  key={act.id}
                  className="btn"
                  onClick={() => { 
                    setModalAction(act.id); 
                    if (catOptions[act.id]) setCategory(catOptions[act.id][0]); 
                  }}
                  style={{ 
                    flex: '1 1 calc(33.333% - 10px)',
                    minWidth: '100px',
                    background: modalAction === act.id ? act.color : 'rgba(0,0,0,0.05)', 
                    color: modalAction === act.id ? '#fff' : 'var(--text-secondary)',
                    border: 'none', padding: '12px 10px', borderRadius: '12px', fontWeight: 700, fontSize: '0.9rem',
                    transition: 'all 0.2s'
                  }}
                >{act.label}</button>
              ))}
            </div>

            {modalAction !== 'Cập nhật' && (
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {['Mua', 'Trả', 'Thu'].includes(modalAction) ? 'Vào mục' : 'Từ mục'}
                </label>
                <div style={{ padding: '12px', background: 'rgba(0,0,0,0.05)', borderRadius: '10px', fontWeight: 700 }}>
                  {account.name}
                </div>
              </div>
            )}

            {['Chuyển khoản', 'Mua', 'Bán', 'Trả', 'Vay'].includes(modalAction) && (
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {['Mua', 'Trả'].includes(modalAction) ? 'Rút từ ví' : 'Đổ vào ví'}
                </label>
                <SearchableSelect 
                  options={allAccounts.filter(a => a.id !== account.id && a.type === 'Khả dụng').map(a => ({ id: a.id, name: a.name }))} 
                  value={targetAccountId} 
                  onChange={setTargetAccountId} 
                  placeholder="Chọn ví cơ động..."
                />
              </div>
            )}

            {modalAction === 'Cập nhật' && isShopee ? (
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>Tổng hạn mức Shopee (VNĐ)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  value={shopeeLimit}
                  onChange={(e) => {
                    const val = e.target.value;
                    const result = /[+\-*/]/.test(val) ? val.replace(/[^0-9+\-*/().\s,]/g, '') : new Intl.NumberFormat('en-US').format(parseInt(val.replace(/[^0-9]/g, ''), 10) || 0);
                    setShopeeLimit(result);
                    const l = evaluateMath(result);
                    const a = evaluateMath(shopeeAvailable);
                    if (l > 0) setModalAmount(new Intl.NumberFormat('en-US').format(l - a));
                  }}
                  onBlur={() => setShopeeLimit(new Intl.NumberFormat('en-US').format(evaluateMath(shopeeLimit)))}
                  style={{ width: '100%', padding: '12px', fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}
                />
                
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>Hạn mức CÒN LẠI (VNĐ)</label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder="Ví dụ: 13178000"
                  value={shopeeAvailable}
                  onChange={(e) => {
                    const val = e.target.value;
                    const result = /[+\-*/]/.test(val) ? val.replace(/[^0-9+\-*/().\s,]/g, '') : new Intl.NumberFormat('en-US').format(parseInt(val.replace(/[^0-9]/g, ''), 10) || 0);
                    setShopeeAvailable(result);
                    const l = evaluateMath(shopeeLimit);
                    const a = evaluateMath(result);
                    if (l > 0) setModalAmount(new Intl.NumberFormat('en-US').format(l - a));
                  }}
                  onBlur={() => setShopeeAvailable(new Intl.NumberFormat('en-US').format(evaluateMath(shopeeAvailable)))}
                  style={{ width: '100%', padding: '12px', fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-cyan)' }}
                  autoFocus
                />
                
                {modalAmount && (
                  <div style={{ marginTop: '10px', fontSize: '0.95rem', color: 'var(--text-secondary)', fontWeight: 600, padding: '10px', background: 'rgba(229,126,61,0.1)', borderRadius: '10px' }}>
                    <span style={{ display: 'block', marginBottom: '5px' }}>👉 Nợ thực tế = Hạn mức - Còn lại: <strong style={{ color: 'var(--accent-red)' }}>{modalAmount} đ</strong></span>
                    {evaluateMath(modalAmount) !== account.balance && (
                      <span style={{ display: 'block', color: evaluateMath(modalAmount) >= account.balance ? 'var(--accent-red)' : 'var(--accent-green)' }}>
                        Biến động so với sổ: {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', signDisplay: 'always' }).format(evaluateMath(modalAmount) - account.balance)}
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  {modalAction === 'Cập nhật' ? 'Nhập TỔNG SỐ hiện tại (VNĐ)' : 'Số tiền (VNĐ)'}
                </label>
                <input 
                  type="text"
                  className="input-field" 
                  placeholder="Ví dụ: 50000 + 20000*2"
                  value={modalAmount}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/[+\-*/]/.test(val)) {
                      setModalAmount(val.replace(/[^0-9+\-*/().\s,]/g, ''));
                    } else {
                      const raw = val.replace(/[^0-9]/g, '');
                      if (raw) setModalAmount(new Intl.NumberFormat('en-US').format(parseInt(raw, 10)));
                      else setModalAmount('');
                    }
                  }}
                  onBlur={() => {
                    if (/[+\-*/]/.test(modalAmount)) {
                      const result = evaluateMath(modalAmount);
                      if (result > 0 || modalAction === 'Cập nhật') {
                        setModalAmount(new Intl.NumberFormat('en-US').format(result));
                      }
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === '=') {
                      e.preventDefault();
                      const result = evaluateMath(modalAmount);
                      if (result > 0 || modalAction === 'Cập nhật') {
                        setModalAmount(new Intl.NumberFormat('en-US').format(result));
                      }
                    }
                  }}
                  style={{ width: '100%', padding: '12px', fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)' }}
                  autoFocus={!isShopee}
                />
                {modalAction === 'Cập nhật' && modalAmount && (
                  <div style={{ marginTop: '5px', fontSize: '0.85rem', color: evaluateMath(modalAmount) >= account.balance ? 'var(--accent-red)' : 'var(--accent-green)', fontWeight: 600 }}>
                    Biến động: {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', signDisplay: 'always' }).format(evaluateMath(modalAmount) - account.balance)}
                  </div>
                )}
              </div>
            )}

            {['Thu', 'Chi', 'Chuyển khoản'].includes(modalAction) && (
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>Hạng mục</label>
                <SearchableSelect 
                  options={(catOptions[modalAction] || []).map(c => ({ id: c, name: c }))} 
                  value={category} 
                  onChange={setCategory} 
                  placeholder="Chọn danh mục..."
                />
              </div>
            )}

              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '5px' }}>
                  Ghi chú (Tùy chọn)
                </label>
                <input 
                  type="text" 
                  className="input-field" 
                  placeholder={modalAction === 'Cập nhật' ? "Lý do biến động..." : "Ăn phở tèo, mua bỉm sữa..."}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{ width: '100%', padding: '12px' }}
                />
                
                {/* Real-time NLP Preview */}
                <div style={{ marginTop: '10px' }}>
                  {isAnalyzing && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: 'var(--accent-gold)', fontStyle: 'italic' }}>
                      <Sparkles size={14} className="animate-spin-slow" /> AI đang phân tích thẻ...
                    </div>
                  )}
                  
                  {!isAnalyzing && (nlpTags.length > 0 || nlpPayees.length > 0) && (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {nlpPayees.map(p => (
                      <span key={`prev-p-${p}`} style={{ fontSize: '0.8rem', background: 'rgba(59, 130, 246, 0.1)', color: 'var(--accent-blue)', padding: '6px 12px', borderRadius: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        @{p} 
                        <X size={16} style={{cursor: 'pointer', opacity: 0.7, padding: '2px'}} onClick={() => {
                          const newSet = new Set(dismissedPayees);
                          newSet.add(p);
                          setDismissedPayees(newSet);
                        }}/>
                      </span>
                    ))}
                    {nlpTags.map(t => (
                      <span key={`prev-t-${t}`} style={{ fontSize: '0.8rem', background: 'rgba(16, 185, 129, 0.1)', color: 'var(--accent-green)', padding: '6px 12px', borderRadius: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        #{t}
                        <X size={16} style={{cursor: 'pointer', opacity: 0.7, padding: '2px'}} onClick={() => {
                          const newSet = new Set(dismissedTags);
                          newSet.add(t);
                          setDismissedTags(newSet);
                        }}/>
                      </span>
                    ))}
                  </div>
                  )}
                </div>
              </div>

            <button 
              className="btn" 
              style={{ width: '100%', padding: '14px', fontSize: '1.1rem', background: 'var(--text-primary)', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px' }}
              onClick={handleSaveTransaction}
              disabled={isPending || !modalAmount || evaluateMath(modalAmount) < 0 || (evaluateMath(modalAmount) === 0 && modalAction !== 'Cập nhật')}
            >
              {isPending ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              Lưu Giao Dịch
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
