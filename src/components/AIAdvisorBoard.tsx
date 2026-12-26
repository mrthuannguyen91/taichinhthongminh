'use client';

import { useMemo, useState, useTransition } from 'react';
import { Target, TrendingUp, Zap, Sparkles, CheckCircle, RefreshCcw } from 'lucide-react';
import { updateBudgets } from '@/app/actions';

interface Props {
  transactions: any[];
  currentBudgets: Record<string, number>;
  carDebt: number;
}

export default function AIAdvisorBoard({ transactions, currentBudgets, carDebt }: Props) {
  const [isPending, startTransition] = useTransition();
  const [strategy, setStrategy] = useState<'aggressive' | 'standard' | 'conservative'>('aggressive');
  const [applied, setApplied] = useState(false);

  // 1. Phân tích Dữ liệu Quá khứ (Empirical Data Analysis)
  const aiData = useMemo(() => {
    // --- PHÂN TÍCH THU NHẬP ---
    const validIncomes = transactions.filter(t => 
      t.type === 'Thu' && !['Điều chỉnh nhanh', 'Hoàn trả', 'Thu hồi nợ'].includes(t.category)
    );

    const monthlyIncomes: Record<string, number> = {};
    validIncomes.forEach(t => {
      const d = new Date(t.date);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      monthlyIncomes[key] = (monthlyIncomes[key] || 0) + t.amount;
    });

    const incomeValues = Object.values(monthlyIncomes);
    const avgIncome = incomeValues.length > 0 ? incomeValues.reduce((a, b) => a + b, 0) / incomeValues.length : 30000000;
    const lowestIncome = incomeValues.length > 0 ? Math.min(...incomeValues) : 30000000;
    const highestIncome = incomeValues.length > 0 ? Math.max(...incomeValues) : 30000000;
    const isVolatile = highestIncome > lowestIncome * 1.5 && lowestIncome > 0;

    // --- PHÂN TÍCH CHI TIÊU QUÁ KHỨ ---
    const validExpenses = transactions.filter(t => 
      t.type === 'Chi' && !['Điều chỉnh nhanh', 'Trả nợ', 'Tài trợ Hũ Mục Tiêu'].includes(t.category)
    );
    
    const categoryTotals: Record<string, number> = {};
    const activeExpenseMonths = new Set<string>();
    
    validExpenses.forEach(t => {
      const d = new Date(t.date);
      activeExpenseMonths.add(`${d.getFullYear()}-${d.getMonth()}`);
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + (t.amount || 0);
    });

    const numExpenseMonths = Math.max(activeExpenseMonths.size, 1);
    const categoryAverages: Record<string, number> = {};
    
    // Đảm bảo có đủ các key từ currentBudgets
    Object.keys(currentBudgets).forEach(cat => {
      if (cat !== 'Trả nợ') {
        categoryAverages[cat] = (categoryTotals[cat] || 0) / numExpenseMonths;
      }
    });

    return {
      avgIncome: Math.round(avgIncome / 10000) * 10000,
      lowestIncome: Math.round(lowestIncome / 10000) * 10000,
      highestIncome: Math.round(highestIncome / 10000) * 10000,
      isVolatile,
      categoryAverages
    };
  }, [transactions, currentBudgets]);

  // AI tự động chọn mức Thu nhập làm mốc dựa trên chiến lược
  const activeIncome = useMemo(() => {
    if (strategy === 'conservative') {
      // Phòng thủ: Dùng 80% trung bình, thay vì dùng tháng thấp nhất tuyệt đối (vì tháng đó có thể do đi du lịch/nghỉ ốm)
      return Math.round((aiData.avgIncome * 0.8) / 10000) * 10000; 
    }
    // Cân bằng & Ép xác: Dùng sức mạnh trung bình dài hạn
    return aiData.avgIncome;
  }, [aiData, strategy]);

  // 2. Thuật toán phân bổ dựa trên Dữ liệu Thực tế (Data-driven Budgeting)
  const recommendedBudgets = useMemo(() => {
    const newBudgets: Record<string, number> = {};
    let totalLiving = 0;

    Object.keys(aiData.categoryAverages).forEach(cat => {
      let pastAvg = aiData.categoryAverages[cat];
      
      // Nếu không có lịch sử (chưa từng chi), dùng hạn mức hiện tại hoặc 1tr
      if (pastAvg === 0) {
        pastAvg = currentBudgets[cat] || 1000000; 
      }

      let proposed = pastAvg;
      if (strategy === 'aggressive') {
        // Cắt Needs 10%, Wants 30% so với quá khứ
        const isWant = ['Cà phê', 'Ngoại giao', 'Chi phí khác'].includes(cat);
        proposed = pastAvg * (isWant ? 0.7 : 0.9);
      } else if (strategy === 'conservative') {
        // Cắt đều 20% để sinh tồn
        proposed = pastAvg * 0.8;
      }
      
      const rounded = Math.round(proposed / 50000) * 50000;
      newBudgets[cat] = rounded;
      totalLiving += rounded;
    });

    // Phần tiền còn lại nã vào Nợ
    let debtPool = activeIncome - totalLiving;
    
    // Ép tối thiểu 7tr nếu thu nhập cho phép
    if (debtPool < 7000000 && activeIncome >= 7000000) {
        debtPool = 7000000;
    } else if (activeIncome < 7000000) {
        debtPool = activeIncome;
    }
    
    newBudgets["Trả nợ"] = Math.max(0, Math.round(debtPool / 50000) * 50000);

    return newBudgets;
  }, [aiData, activeIncome, strategy, currentBudgets]);

  // 3. Bản đồ lộ trình trả nợ (Mô phỏng Dư nợ giảm dần chính xác)
  const payoffMonths = useMemo(() => {
    const monthlyPayment = recommendedBudgets["Trả nợ"];
    if (monthlyPayment <= 0 || carDebt <= 0) return 0;
    
    let balance = carDebt;
    let months = 0;
    const monthlyRate = 0.075 / 12; // Lãi suất 7.5%/năm

    while (balance > 0 && months < 360) {
      const interest = balance * monthlyRate;
      const principal = monthlyPayment - interest;
      if (principal <= 0) return 999; // Lãi đẻ cao hơn tiền trả -> Không bao giờ hết nợ
      balance -= principal;
      months++;
    }
    return months;
  }, [carDebt, recommendedBudgets]);

  const payoffDate = useMemo(() => {
    if (payoffMonths === 0) return null;
    const d = new Date();
    d.setMonth(d.getMonth() + payoffMonths);
    return d;
  }, [payoffMonths]);

  const handleApply = () => {
    startTransition(async () => {
      await updateBudgets(recommendedBudgets);
      setApplied(true);
      setTimeout(() => setApplied(false), 3000);
    });
  };

  const formatMoney = (v: number) => new Intl.NumberFormat('vi-VN').format(v);

  return (
    <div className="glass-card" style={{ padding: '30px', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(16, 185, 129, 0.02) 100%)', border: '1px solid rgba(16, 185, 129, 0.3)', marginBottom: '30px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '25px' }}>
        <div style={{ background: '#10b981', padding: '12px', borderRadius: '50%', color: '#fff', boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)' }}>
          <Sparkles size={28} />
        </div>
        <div>
          <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#10b981', margin: 0 }}>Cố Vấn Tài Chính AI</h2>
          <p style={{ margin: '5px 0 0 0', color: 'var(--text-secondary)' }}>Phân tích dữ liệu thực tế và kiến tạo Kế hoạch tự do tài chính.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '30px' }}>
        {/* Cột trái: Phân tích & Lộ trình */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div style={{ background: 'rgba(255,255,255,0.7)', padding: '20px', borderRadius: '15px' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px' }}>
              Thu Nhập Thực Lực (TB Dài Hạn)
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--text-primary)' }}>
              {formatMoney(activeIncome)} đ
            </div>
            
            {aiData.isVolatile && (
              <div style={{ marginTop: '15px', padding: '12px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '10px', border: '1px solid rgba(245, 158, 11, 0.3)', color: 'var(--accent-gold)' }}>
                <strong>⚠️ AI Nhận diện Dòng tiền Kinh doanh (Bấp bênh):</strong>
                <div style={{ fontSize: '0.85rem', marginTop: '5px', lineHeight: '1.4' }}>
                  Tháng cao nhất ({formatMoney(aiData.highestIncome)}đ) và thấp nhất ({formatMoney(aiData.lowestIncome)}đ) chênh lệch rất lớn. Tuy nhiên, <strong>sức kiếm tiền trung bình dài hạn của sếp vẫn đạt {formatMoney(aiData.avgIncome)}đ/tháng</strong>. AI sẽ sử dụng mức trung bình thực lực này làm chuẩn. Sếp nhớ duy trì Hồ Chứa để bù đắp thanh khoản cho những tháng hụt thu nhé!
                </div>
              </div>
            )}
          </div>

          <div style={{ background: 'rgba(255,255,255,0.7)', padding: '20px', borderRadius: '15px' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TrendingUp size={16} /> Thẩm Định Master Blueprint (36 Tháng)
            </div>
            {payoffDate ? (
              payoffMonths > 36 ? (
                <div style={{ padding: '15px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '10px', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                  <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--accent-red)' }}>
                    PHÁ SẢN KẾ HOẠCH 3 NĂM!
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
                    Với thu nhập hiện tại, sếp chỉ đóng được {formatMoney(recommendedBudgets["Trả nợ"])}đ/tháng. Sếp sẽ phải cày cuốc đến tận <strong>Tháng {payoffDate.getMonth() + 1}/{payoffDate.getFullYear()} ({payoffMonths} tháng)</strong> mới trả xong xe. <br/><br/>
                    Hãy tìm cách gia tăng thu nhập để có tiền bơm vào Hồ Chứa ngay!
                  </div>
                </div>
              ) : (
                <div style={{ padding: '15px', background: 'rgba(16, 185, 129, 0.1)', borderRadius: '10px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 900, color: 'var(--accent-green)' }}>
                    Tháng {payoffDate.getMonth() + 1}/{payoffDate.getFullYear()}
                  </div>
                  <div style={{ fontSize: '0.95rem', color: 'var(--text-secondary)', marginTop: '8px', fontWeight: 600 }}>
                    TUYỆT VỜI! Sếp sẽ tất toán trong {payoffMonths} tháng. Hoàn toàn vượt tiến độ của Master Blueprint 36 tháng!
                  </div>
                </div>
              )
            ) : (
              <div style={{ color: 'var(--text-secondary)' }}>Không có nợ hoặc số tiền trả bằng 0</div>
            )}
          </div>

          <div style={{ marginTop: 'auto' }}>
            <label style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '10px' }}>Chiến lược quy hoạch:</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              <button 
                onClick={() => setStrategy('aggressive')}
                style={{ 
                  flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                  background: strategy === 'aggressive' ? '#10b981' : 'rgba(16, 185, 129, 0.1)',
                  color: strategy === 'aggressive' ? '#fff' : '#10b981'
                }}>
                Tất Tay Nợ
              </button>
              <button 
                onClick={() => setStrategy('standard')}
                style={{ 
                  flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                  background: strategy === 'standard' ? '#3b82f6' : 'rgba(59, 130, 246, 0.1)',
                  color: strategy === 'standard' ? '#fff' : '#3b82f6'
                }}>
                Cân Bằng
              </button>
              <button 
                onClick={() => setStrategy('conservative')}
                style={{ 
                  flex: 1, padding: '10px', borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer', transition: 'all 0.2s',
                  background: strategy === 'conservative' ? '#f59e0b' : 'rgba(245, 158, 11, 0.1)',
                  color: strategy === 'conservative' ? '#fff' : '#f59e0b'
                }}>
                Phòng Thủ
              </button>
            </div>
          </div>
        </div>

        {/* Cột phải: Đề xuất Ngân sách */}
        <div style={{ background: '#fff', borderRadius: '20px', padding: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', position: 'relative' }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: 0 }}>Ngân Sách Tối Ưu Đề Xuất</h3>
            <div style={{ fontSize: '0.85rem', fontWeight: 700, color: strategy === 'aggressive' ? '#10b981' : (strategy === 'standard' ? '#3b82f6' : '#f59e0b'), background: strategy === 'aggressive' ? 'rgba(16, 185, 129, 0.1)' : (strategy === 'standard' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(245, 158, 11, 0.1)'), padding: '5px 12px', borderRadius: '20px' }}>
              {strategy === 'aggressive' ? 'ÉP XÁC TRẢ NỢ' : (strategy === 'standard' ? 'DUY TRÌ QUÁ KHỨ' : 'PHÒNG THỦ RỦI RO')}
            </div>
          </div>

          <div style={{ marginBottom: '20px', fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            AI đã quét <strong>toàn bộ lịch sử chi tiêu thực tế</strong> của sếp và tái cơ cấu lại ngân sách như sau: 
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '8px', paddingLeft: '10px', borderLeft: `2px solid ${strategy === 'aggressive' ? '#10b981' : (strategy === 'standard' ? '#3b82f6' : '#f59e0b')}` }}>
              {strategy === 'aggressive' && <span>• <strong>Ép xác:</strong> Cắt giảm 10% các khoản Thiết yếu và gọt sạch 30% các khoản Tận hưởng so với mức chi tiêu trung bình quá khứ. Dồn toàn lực cho Nợ!</span>}
              {strategy === 'standard' && <span>• <strong>Cân bằng:</strong> Giữ nguyên mức chi tiêu trung bình thực tế của sếp trong quá khứ. Phần thu nhập dôi ra được đẩy hết vào Nợ.</span>}
              {strategy === 'conservative' && <span>• <strong>Sinh tồn:</strong> Siết chặt 20% toàn bộ các khoản chi do thu nhập bấp bênh, đảm bảo sống sót qua tháng đói kém.</span>}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '25px' }}>
            {Object.keys(recommendedBudgets).map((key) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 15px', background: 'var(--bg-color)', borderRadius: '10px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{key}</span>
                <span style={{ fontWeight: 800, color: 'var(--text-primary)' }}>{formatMoney(recommendedBudgets[key as keyof typeof recommendedBudgets])} đ</span>
              </div>
            ))}
          </div>

          <button 
            onClick={handleApply}
            disabled={isPending || applied}
            style={{ 
              width: '100%', padding: '15px', borderRadius: '12px', border: 'none', 
              background: applied ? '#10b981' : 'linear-gradient(45deg, #10b981, #3b82f6)', 
              color: '#fff', fontWeight: 800, fontSize: '1.1rem', cursor: (isPending || applied) ? 'default' : 'pointer',
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px',
              boxShadow: applied ? 'none' : '0 10px 25px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.3s ease'
            }}
          >
            {applied ? (
              <><CheckCircle size={20} /> ĐÃ ÁP DỤNG THÀNH CÔNG</>
            ) : isPending ? (
              <><RefreshCcw size={20} className="spin" /> ĐANG XỬ LÝ...</>
            ) : (
              <><Zap size={20} /> ÁP DỤNG KẾ HOẠCH NÀY NGAY</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
