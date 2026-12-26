'use client';

import { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { BrainCircuit, AlertTriangle, TrendingUp, Zap, PiggyBank, ShieldCheck, Clock, ArrowRight } from 'lucide-react';

export default function WarRoomDashboard({ 
  historicalTransactions, 
  currentDebt, 
  currentBufferBalance 
}: { 
  historicalTransactions: any[],
  currentDebt: number,
  currentBufferBalance: number
}) {
  const [extraPayment, setExtraPayment] = useState<number>(0);
  const [selectedCard, setSelectedCard] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 1. Dữ liệu Lịch sử & Dự phóng
  const forecastData = useMemo(() => {
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    
    let sum12Months = 0;
    let count12Months = 0;
    
    historicalTransactions.forEach(tx => {
      const d = new Date(tx.date);
      if (tx.type === 'Thu' && tx.category === 'Lương cơ bản' && d >= oneYearAgo) {
        sum12Months += tx.amount;
        count12Months++;
      }
    });
    
    const avgIncome = count12Months > 0 ? (sum12Months / count12Months) : 25000000;
    const netMonthlySurplus = avgIncome - 14000000; 

    const data = [];
    let runningBuffer = currentBufferBalance;
    let runningDebt = currentDebt;
    
    const today = new Date();
    
    for (let i = 0; i <= 12; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const monthStr = `T${d.getMonth() + 1}/${d.getFullYear()}`;
      
      data.push({
        month: monthStr,
        buffer: runningBuffer,
        debt: runningDebt > 0 ? runningDebt : 0,
      });

      runningBuffer += (netMonthlySurplus - extraPayment);
      runningDebt -= ((7000000 + extraPayment) / 1.05);
    }
    
    return data;
  }, [historicalTransactions, currentBufferBalance, currentDebt, extraPayment]);

  const simOriginalMonths = currentDebt > 0 ? Math.ceil(currentDebt / (7000000 / 1.05)) : 0;
  const simNewMonths = currentDebt > 0 && extraPayment > 0 ? Math.ceil(currentDebt / ((7000000 + extraPayment) / 1.05)) : simOriginalMonths;
  const savedMonths = simOriginalMonths - simNewMonths;
  
  const savedInterest = savedMonths * 1000000; 

  const safetyThreshold = 42000000; 
  const isDanger = currentBufferBalance < safetyThreshold;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* KHU VỰC 1: RADAR CẢNH BÁO & TỐI ƯU */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 350px), 1fr))', gap: '20px' }}>
        
        <div 
          className="glass-card card-hover" 
          onClick={() => setSelectedCard('radar')}
          style={{ padding: '25px', borderLeft: isDanger ? '4px solid #ef4444' : '4px solid #10b981', position: 'relative', overflow: 'hidden', cursor: 'pointer', transition: 'all 0.3s ease' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
            <div style={{ padding: '12px', background: isDanger ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', borderRadius: '12px', color: isDanger ? '#ef4444' : '#10b981' }}>
              {isDanger ? <AlertTriangle size={28} /> : <ShieldCheck size={28} />}
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Radar An Toàn (Safety Valve)</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>Mức an toàn sinh tồn: 42.000.000đ</p>
            </div>
          </div>
          
          <div style={{ marginTop: '20px', fontSize: '1.05rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            Số dư Hồ chứa hiện tại: <strong style={{ color: 'var(--text-primary)', fontSize: '1.2rem' }}>{currentBufferBalance.toLocaleString('vi-VN')} đ</strong><br/>
            {isDanger ? (
              <span style={{ color: '#ef4444' }}>⚠️ Hồ chứa đang dưới mức an toàn! Hãy siết chặt các van chi tiêu phụ.</span>
            ) : (
              <span style={{ color: '#10b981' }}>✅ Hồ chứa đang vượt mức an toàn sinh tồn. Dòng tiền gia đình hoàn toàn vững chãi!</span>
            )}
          </div>
        </div>

        <div 
          className="glass-card card-hover" 
          onClick={() => setSelectedCard('idle')}
          style={{ padding: '25px', borderLeft: '4px solid #8b5cf6', cursor: 'pointer', transition: 'all 0.3s ease' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px' }}>
            <div style={{ padding: '12px', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px', color: '#8b5cf6' }}>
              <PiggyBank size={28} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Tối Ưu Tiền Chết (Idle Money)</h3>
              <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '0.9rem' }}>Quét lượng tiền nhàn rỗi trong Hồ chứa</p>
            </div>
          </div>
          
          <div style={{ marginTop: '20px', fontSize: '1.05rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
            Lượng tiền dư thừa an toàn: <strong style={{ color: '#8b5cf6', fontSize: '1.2rem' }}>{Math.max(0, currentBufferBalance - safetyThreshold).toLocaleString('vi-VN')} đ</strong><br/>
            <span>💡 Trợ lý gợi ý: Hãy chuyển số tiền này vào <strong>Túi Thần Tài/Gửi Góp</strong> (Lãi ~5.5%/năm) để sinh lời qua đêm. Tiền đẻ ra sẽ bao luôn tiền đổ xăng xe!</span>
          </div>
        </div>

      </div>

      {/* KHU VỰC 2: BỘ GIẢ LẬP TĂNG TỐC (FAST-TRACK SIMULATOR) */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Zap size={24} color="#f59e0b" /> Giả Lập Tăng Tốc Trả Nợ (Fast-track Simulator)
        </h2>
        
        {currentDebt <= 0 ? (
          <div style={{ background: 'rgba(16, 185, 129, 0.15)', padding: '20px', borderRadius: '12px', borderLeft: '4px solid #10b981', marginTop: '20px' }}>
            <h3 style={{ color: '#10b981', fontSize: '1.2rem', margin: '0 0 10px 0' }}>🎉 CHÚC MỪNG CHỦ NHÂN! 🎉</h3>
            <p style={{ color: 'var(--text-secondary)', margin: 0, fontSize: '1.05rem', lineHeight: 1.6 }}>
              Dựa trên dữ liệu 31 tháng thu nhập thực tế, nếu anh áp dụng triệt để chiến thuật <strong>"Cuối năm đập toàn bộ Buffer vào nợ gốc"</strong>, thì khoản nợ Ô tô 490 triệu của anh <strong>ĐÃ ĐƯỢC TẤT TOÁN HOÀN TOÀN</strong> từ lâu! <br/><br/>
              Hệ thống giả lập xác nhận anh hiện đang hoàn toàn <strong>TỰ DO TÀI CHÍNH</strong> khỏi khoản nợ này.
            </p>
          </div>
        ) : (
          <>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
              Hãy thử kéo thanh trượt bên dưới để xem điều gì xảy ra nếu anh trích thêm tiền thặng dư vào trả nợ gốc ngân hàng mỗi tháng.
            </p>

            <div style={{ display: 'flex', gap: '40px', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 300px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 600 }}>Trả thêm mỗi tháng:</span>
                  <span style={{ color: '#f59e0b', fontWeight: 700, fontSize: '1.1rem' }}>+ {extraPayment.toLocaleString('vi-VN')} đ</span>
                </div>
                <input 
                  type="range" 
                  min="0" max="20000000" step="500000" 
                  value={extraPayment} 
                  onChange={(e) => setExtraPayment(Number(e.target.value))}
                  style={{ width: '100%', height: '8px', accentColor: '#f59e0b', borderRadius: '4px', cursor: 'pointer' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  <span>0 đ</span>
                  <span>20 Triệu</span>
                </div>
              </div>

              <div style={{ flex: '1 1 300px', display: 'flex', gap: '15px', flexDirection: 'column' }}>
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '15px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#10b981', fontWeight: 600 }}>
                    <Clock size={20} /> Rút ngắn thời gian mang nợ
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#10b981' }}>{savedMonths} Tháng</div>
                </div>
                
                <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '15px 20px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#3b82f6', fontWeight: 600 }}>
                    <TrendingUp size={20} /> Tiết kiệm tiền lãi (Ước tính)
                  </div>
                  <div style={{ fontSize: '1.4rem', fontWeight: 800, color: '#3b82f6' }}>~ {savedInterest.toLocaleString('vi-VN')} đ</div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* KHU VỰC 3: CỖ MÁY THỜI GIAN (FORECASTING) */}
      <div className="glass-card" style={{ padding: '30px' }}>
        <h2 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
          <BrainCircuit size={24} color="var(--accent-cyan)" /> Cỗ Máy Thời Gian - Dự phóng 12 tháng tới
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '30px' }}>
          Đồ thị dự báo sự cạn kiệt của <strong>Nợ Ô tô</strong> (Đỏ) và sự phình to của <strong>Hồ Chứa</strong> (Xanh lá), có áp dụng mức trả thêm của thanh trượt bên trên.
        </p>

        <div style={{ height: '400px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={forecastData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorBuffer" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorDebt" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="month" stroke="var(--text-secondary)" fontSize={12} />
              <YAxis 
                stroke="var(--text-secondary)" 
                fontSize={12} 
                tickFormatter={(value) => `${(value / 1000000).toFixed(0)}Tr`}
              />
              <Tooltip 
                contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                itemStyle={{ fontWeight: 600 }}
                formatter={(value: any) => [`${Number(value).toLocaleString('vi-VN')} đ`]}
              />
              
              <ReferenceLine y={safetyThreshold} stroke="#f59e0b" strokeDasharray="3 3" label={{ position: 'top', value: 'Mức an toàn sinh tồn', fill: '#f59e0b', fontSize: 12 }} />

              <Area type="monotone" dataKey="buffer" name="Hồ Chứa" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorBuffer)" />
              <Area type="monotone" dataKey="debt" name="Dư nợ Ô tô" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorDebt)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* MODAL CHI TIẾT */}
      {mounted && selectedCard && createPortal(
        <div 
          style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, padding: '20px' }}
          onClick={() => setSelectedCard(null)}
        >
          <div 
            className="glass-card animate-fade-in" 
            style={{ width: '100%', maxWidth: '600px', padding: '30px', position: 'relative', maxHeight: '85dvh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedCard(null)} 
              style={{ position: 'absolute', top: '15px', right: '15px', background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '1.2rem' }}
            >
              ✕
            </button>

            {selectedCard === 'radar' && (
              <>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <ShieldCheck size={28} color="#10b981" /> Chi Tiết Radar An Toàn
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  <div style={{ padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>1. Mức an toàn sinh tồn (42.000.000 đ)</strong>
                    <p style={{ margin: '5px 0 0 0' }}>= 14.000.000 đ (Chi phí cố định hàng tháng) x 3 tháng</p>
                  </div>
                  <div style={{ padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>2. Số dư Hồ chứa hiện tại ({currentBufferBalance.toLocaleString('vi-VN')} đ)</strong>
                    <p style={{ margin: '5px 0 0 0' }}>Được hệ thống tổng hợp tự động từ tất cả các Ví có phân loại là "Tích lũy".</p>
                  </div>
                </div>
              </>
            )}

            {selectedCard === 'idle' && (
              <>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <PiggyBank size={28} color="#8b5cf6" /> Tối Ưu Tiền Chết
                </h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  <div style={{ padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>Lượng tiền dư thừa ({Math.max(0, currentBufferBalance - safetyThreshold).toLocaleString('vi-VN')} đ)</strong>
                  </div>
                  <div style={{ padding: '15px', background: 'rgba(139, 92, 246, 0.1)', borderRadius: '12px' }}>
                    <strong style={{ color: '#8b5cf6' }}>Khuyến nghị Đầu tư:</strong>
                    <p style={{ margin: '5px 0 0 0' }}>Hãy nạp ngay số tiền này vào các ứng dụng tích lũy linh hoạt để sinh lời thụ động!</p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
