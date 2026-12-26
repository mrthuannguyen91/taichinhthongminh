import { getBufferData, getCarDebt, getAccounts } from '@/app/actions';
import CarPaymentForm from './CarPaymentForm';
import CarLoanProjection from './CarLoanProjection';
import OutflowManager from '@/components/OutflowManager';

export const dynamic = 'force-dynamic';

export default async function BufferPage() {
  const { bufferFund } = await getBufferData();
  const currentDebt = await getCarDebt();
  const originalDebt = 490000000;
  
  const accounts = await getAccounts();
  const availableAccounts = accounts.filter(a => a.type === 'Khả dụng' || a.type === 'Tích lũy');

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const progress = Math.max(0, Math.min(100, ((originalDebt - currentDebt) / originalDebt) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', paddingBottom: '60px' }}>
      <section className="animate-fade-in">
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '20px' }}>
          ⛲ Hồ Chứa <span className="text-gradient">Tích Lũy</span>
        </h1>

        <div className="glass-card" style={{ padding: '25px', marginBottom: '30px', border: '1px solid var(--border-color)', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>Ví Thu Nhập</div>
            <div style={{ background: 'var(--bg-dark)', padding: '10px 20px', borderRadius: '8px', border: '1px solid var(--accent-blue)', fontWeight: 700 }}>40.000.000đ</div>
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>────────&gt;</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>Trạm Trung Chuyển</div>
            <div style={{ background: 'var(--bg-dark)', padding: '12px 25px', borderRadius: '12px', border: '2px solid var(--accent-green)', fontWeight: 800, color: 'var(--accent-green)', boxShadow: '0 0 20px rgba(16, 185, 129, 0.2)' }}>Hồ Chứa</div>
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>────────&gt;</div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '5px' }}>Trích Xuất</div>
            <div style={{ background: 'var(--bg-dark)', padding: '10px 20px', borderRadius: '8px', border: '1px dashed var(--accent-red)', fontWeight: 700, color: 'var(--accent-red)' }}>Van Xả Cố Định 14tr</div>
          </div>
          <div style={{ color: 'var(--text-secondary)' }}>────────&gt;</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ background: 'var(--bg-dark)', padding: '8px 15px', borderRadius: '6px', border: '1px solid var(--accent-gold)', fontSize: '0.85rem', fontWeight: 600 }}>Thặng dư Mục Tiêu</div>
            <div style={{ background: 'var(--bg-dark)', padding: '8px 15px', borderRadius: '6px', border: '1px solid var(--accent-gold)', fontSize: '0.85rem', fontWeight: 600 }}>Gốc Ô tô Cuối Năm</div>
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
          <div className="glass-card" style={{ padding: '30px', border: '2px solid var(--accent-green)', textAlign: 'center', minWidth: '350px' }}>
            <div className="text-secondary" style={{ fontSize: '1.2rem', marginBottom: '10px' }}>Số dư Hồ Chứa Tích Lũy</div>
            <div style={{ fontSize: '3rem', fontWeight: 900, color: 'var(--accent-green)' }}>{formatMoney(bufferFund)}</div>
            <div style={{ marginTop: '10px', fontSize: '0.95rem', color: 'var(--text-secondary)' }}>Tiền chênh lệch từ Ngân sách được tự động chuyển vào đây.</div>
          </div>
        </div>
      </section>

      <section className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '20px' }}>
          🚗 Dư nợ mua xe <span className="text-gradient">(Veloz)</span>
        </h1>
        
        <div className="glass-card" style={{ padding: '30px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
            <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>Tiến độ trả nợ</span>
            <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--accent-gold)' }}>{progress.toFixed(1)}%</span>
          </div>
          
          <div style={{ width: '100%', height: '16px', background: 'rgba(255,255,255,0.1)', borderRadius: '8px', overflow: 'hidden', marginBottom: '20px' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-gold), var(--accent-green))', transition: 'width 1s ease' }}></div>
          </div>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
            <span>Dư nợ hiện tại: <strong style={{ color: 'var(--text-primary)' }}>{formatMoney(currentDebt)}</strong></span>
            <span>Gốc ban đầu: {formatMoney(originalDebt)}</span>
          </div>

          <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '30px 0' }} />
          
          <CarPaymentForm currentDebt={currentDebt} accounts={availableAccounts} maxAmount={bufferFund} />
          <OutflowManager bufferBalance={bufferFund} />
        </div>
        
        <CarLoanProjection />
      </section>
    </div>
  );
}
