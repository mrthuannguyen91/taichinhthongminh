'use client';

import { useMemo, useState } from 'react';
import { Account } from '@/app/actions';
import { ShieldAlert, TrendingUp, X, Sparkles, AlertOctagon } from 'lucide-react';

interface Props {
  transactions: any[];
  accounts: Account[];
  budgets: Record<string, number>;
  bufferBalance: number;
}

interface Insight {
  id: string;
  type: 'discipline' | 'optimize';
  title: string;
  message: string;
  icon: any;
  color: string;
}

export default function AIAssistant({ transactions, accounts, budgets, bufferBalance }: Props) {
  const [dismissed, setDismissed] = useState<string[]>([]);

  const insights = useMemo(() => {
    const list: Insight[] = [];
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const currentDay = now.getDate();

    // Tính toán dữ liệu
    let totalBudget = 0;
    Object.values(budgets).forEach(v => totalBudget += v);

    let spentThisMonth = 0;
    let recentBigPurchase: any = null;

    transactions.forEach(tx => {
      const d = new Date(tx.date);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear && tx.type === 'Chi' && tx.category !== 'Điều chỉnh nhanh') {
        // Chỉ cộng vào Burn Rate nếu là chi tiêu sinh hoạt (có trong ngân sách)
        if (budgets[tx.category] !== undefined) {
          spentThisMonth += (tx.amount || 0);
        }
        
        // Giao dịch lớn trong 3 ngày gần đây (Loại trừ Trả nợ và Tài trợ Hũ Mục Tiêu)
        const daysDiff = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
        if (daysDiff <= 3 && tx.amount > 2000000 && tx.category !== 'Trả nợ' && tx.category !== 'Tài trợ Hũ Mục Tiêu') {
          recentBigPurchase = tx;
        }
      }
    });

    const liquidBalance = accounts.filter(a => a.type === 'Khả dụng').reduce((sum, a) => sum + (a.balance || 0), 0);

    // --- RULE 1: Kỷ Luật - Burn Rate ---
    const expectedSpent = (totalBudget / 30) * currentDay;
    if (spentThisMonth > expectedSpent * 1.3) {
      list.push({
        id: 'burn-rate',
        type: 'discipline',
        title: 'Cảnh báo Tốc độ Chi tiêu',
        message: `Tốc độ chi tiêu đang vượt 30% mức an toàn. Gia đình đã tiêu ${new Intl.NumberFormat('vi-VN').format(spentThisMonth)}đ trong khi ngân sách chuẩn đến hôm nay chỉ nên là ${new Intl.NumberFormat('vi-VN').format(Math.round(expectedSpent))}đ. Nếu giữ đà này, nhà mình sẽ vỡ quỹ trước ngày 25!`,
        icon: ShieldAlert,
        color: 'var(--accent-red)'
      });
    }

    // --- RULE 2: Kỷ Luật - Đánh thuế cảm xúc ---
    if (recentBigPurchase) {
      const daysDelayed = Math.round((recentBigPurchase.amount / 7000000) * 30);
      list.push({
        id: 'big-purchase',
        type: 'discipline',
        title: 'Cái giá của sự Xa xỉ',
        message: `Khoản chi "${recentBigPurchase.category}" trị giá ${new Intl.NumberFormat('vi-VN').format(recentBigPurchase.amount)}đ vừa rồi đã làm ngày trả dứt nợ Ô tô lùi lại ${daysDelayed} ngày. Hãy cân nhắc kỹ hơn trong lần quẹt thẻ tới nhé!`,
        icon: AlertOctagon,
        color: 'var(--accent-gold)'
      });
    }

    // --- RULE 3: Tối Ưu - Radar Đảo Nợ ---
    if (liquidBalance > 40000000) {
      const excessFunds = liquidBalance - 10000000;
      const interestSaved = excessFunds * 0.075; // Save interest if pay down leaving 10M
      list.push({
        id: 'auto-refinance',
        type: 'optimize',
        title: 'Radar Tối Ưu Dòng Tiền',
        message: `Anh đang để không ${new Intl.NumberFormat('vi-VN').format(liquidBalance)}đ trong tài khoản thanh khoản mà không sinh lời. Nếu trích bớt ${new Intl.NumberFormat('vi-VN').format(excessFunds)}đ đi trả gốc xe trước hạn, anh sẽ tiết kiệm được ${new Intl.NumberFormat('vi-VN').format(interestSaved)}đ tiền lãi 7.5% mỗi năm!`,
        icon: TrendingUp,
        color: 'var(--accent-cyan)'
      });
    }

    // --- RULE 4: Tối Ưu - Chiến lược Quét Đáy ---
    if (currentDay >= 25 && spentThisMonth < totalBudget) {
      const saved = totalBudget - spentThisMonth;
      if (saved > 500000) {
        list.push({
          id: 'bottom-sweeping',
          type: 'optimize',
          title: 'Chiến lược "Quét Đáy"',
          message: `Sắp hết tháng mà nhà mình vẫn còn dư ${new Intl.NumberFormat('vi-VN').format(saved)}đ trong ngân sách sinh hoạt. Quá đỉnh! Hãy dùng số tiền thặng dư này "quét" thẳng vào Hồ Chứa để dập nợ xe ngay lập tức nhé.`,
          icon: Sparkles,
          color: 'var(--accent-green)'
        });
      }
    }

    return list;
  }, [transactions, accounts, budgets, bufferBalance]);

  const activeInsights = insights.filter(i => !dismissed.includes(i.id));

  if (activeInsights.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '40px' }}>
      <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <Sparkles size={20} color="var(--accent-cyan)" /> Tư vấn AI (Dual-Core)
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px' }}>
        {activeInsights.map(insight => {
          const Icon = insight.icon;
          return (
            <div key={insight.id} className="glass-card animate-fade-in" style={{ padding: '20px', position: 'relative', borderLeft: `4px solid ${insight.color}` }}>
              <button 
                onClick={() => setDismissed([...dismissed, insight.id])}
                style={{ position: 'absolute', top: '5px', right: '5px', padding: '12px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', borderRadius: '50%' }}
              >
                <X size={20} />
              </button>
              
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '15px' }}>
                <div style={{ background: 'rgba(255,255,255,0.05)', padding: '12px', borderRadius: '12px', color: insight.color }}>
                  <Icon size={24} />
                </div>
                <div style={{ paddingRight: '20px' }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', color: insight.type === 'discipline' ? 'var(--accent-red)' : 'var(--accent-cyan)', marginBottom: '5px' }}>
                    {insight.type === 'discipline' ? '🤵 Trợ Lý "Kỷ Luật"' : '🧙 Quân Sư "Tối Ưu"'}
                  </div>
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)' }}>{insight.title}</h4>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                    {insight.message}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
