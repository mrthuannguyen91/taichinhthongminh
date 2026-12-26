import { getAccounts, getCarDebt, getTransactions, getAllHistoricalTransactions, getBudgets, getBufferData, Account, getGoals, getSnapshots } from './actions';
import WalletCard from '@/components/WalletCard';
import ExpandableColumn from '@/components/ExpandableColumn';
import NetWorthHeader from '@/components/NetWorthHeader';
import { ShieldCheck, AlertTriangle } from 'lucide-react';
import AIAssistant from '@/components/AIAssistant';
import ForecastChart from '@/components/ForecastChart';
import GoodNewsRadar from '@/components/GoodNewsRadar';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const accounts = await getAccounts();
  const carDebt = await getCarDebt();
  const transactions = await getTransactions();
  const allTransactions = await getAllHistoricalTransactions();
  const budgets = await getBudgets();
  const { bufferFund } = await getBufferData();

  const getBalanceByType = (type: string) => {
    return accounts.filter(a => a.type === type).reduce((sum, a) => sum + a.balance, 0);
  };

  const khaDung = getBalanceByType('Khả dụng');
  const tichLuy = getBalanceByType('Tích lũy');
  const duThu = accounts.filter(a => a.type === 'Dự thu').reduce((sum, a) => sum + Math.abs(a.balance), 0);
  const duKienChi = accounts.filter(a => a.type === 'Dự kiến chi').reduce((sum, a) => sum + Math.abs(a.balance), 0);

  // Quỹ Mục Tiêu (Goals)
  const goals = await getGoals();
  const totalGoalsFund = goals.reduce((sum, g) => sum + g.current_amount, 0);

  // Logic Net Worth: (Tài sản) - (Nợ ngắn hạn + Nợ dài hạn)
  const totalAssets = khaDung + tichLuy + duThu + totalGoalsFund;
  const liquidLiabilities = duKienChi;
  const totalLiabilities = duKienChi + carDebt; 
  const netWorth = totalAssets - totalLiabilities;
  const shortTermNetWorth = totalAssets - liquidLiabilities; // Tích lũy ròng (Bỏ qua nợ dài hạn)
  const liquidNetWorth = khaDung; // Tiền mặt thực tế

  // Health Score: Liquidity Ratio
  const totalWealth = khaDung + tichLuy + totalGoalsFund;
  const liquidityRatio = totalWealth > 0 ? (khaDung / totalWealth) * 100 : 0;
  
  let healthMessage = "";
  let HealthIcon = ShieldCheck;
  let healthColor = "var(--text-green)";
  let borderColor = "rgba(16, 185, 129, 0.5)"; // Greenish border
  let bgColor = "rgba(16, 185, 129, 0.1)"; // Greenish background
  
  if (liquidityRatio < 10) {
    healthMessage = "CẢNH BÁO: Thanh khoản quá thấp (<10%). Cần bổ sung tiền mặt phòng rủi ro.";
    HealthIcon = AlertTriangle;
    healthColor = "var(--text-red)";
    borderColor = "rgba(225, 29, 72, 0.5)";
    bgColor = "rgba(225, 29, 72, 0.1)";
  } else if (liquidityRatio > 50) {
    healthMessage = "LƯU Ý: Tiền mặt quá nhiều (>50%). Đang lãng phí cơ hội sinh lời.";
    HealthIcon = AlertTriangle;
    healthColor = "var(--accent-gold)";
    borderColor = "rgba(245, 158, 11, 0.5)";
    bgColor = "rgba(245, 158, 11, 0.1)";
  } else {
    healthMessage = "Tuyệt vời! Tỷ lệ thanh khoản và tích lũy đang ở mức chuẩn xác của chuyên gia.";
  }

  const customCategories = Array.from(new Set(allTransactions.map((t: any) => t.category))).filter(Boolean) as string[];

  const snapshots = await getSnapshots();

  const formatMoney = (val: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  };

  const renderWallets = (type: string) => {
    const filtered = accounts.filter(a => a.type === type);
    if (filtered.length === 0) return <div className="text-secondary" style={{ fontStyle: 'italic', paddingLeft: '10px' }}>Chưa có dữ liệu...</div>;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {filtered.map(acc => {
          const lastTx = allTransactions.find(t => t.account_id === acc.id || t.target_account_id === acc.id);
          return <WalletCard key={acc.id} account={acc} budgets={budgets} allAccounts={accounts} lastTxDate={lastTx?.date} customCategories={customCategories} />;
        })}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '50px', paddingBottom: '60px' }}>
      {/* Header Metric */}
      <NetWorthHeader 
        netWorth={new Intl.NumberFormat('vi-VN').format(netWorth) + ' đ'}
        shortTermNetWorth={new Intl.NumberFormat('vi-VN').format(shortTermNetWorth) + ' đ'}
        liquidNetWorth={new Intl.NumberFormat('vi-VN').format(liquidNetWorth) + ' đ'}
        totalAssets={formatMoney(totalAssets)}
        totalLiabilities={formatMoney(totalLiabilities)}
        khaDung={formatMoney(khaDung)}
        tichLuy={formatMoney(tichLuy)}
        duThu={formatMoney(duThu)}
        duKienChi={formatMoney(duKienChi)}
        carDebt={formatMoney(carDebt)}
        snapshots={snapshots}
        rawNetWorth={netWorth}
        rawShortTermNetWorth={shortTermNetWorth}
        allTransactions={allTransactions}
      />

      <GoodNewsRadar transactions={allTransactions} />

      {/* Tích hợp AIAssistant */}
      <AIAssistant 
        transactions={transactions} 
        accounts={accounts} 
        budgets={budgets} 
        bufferBalance={bufferFund} 
      />

      {/* Health Score */}
      <section className="glass-card" style={{ padding: '25px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '20px', background: bgColor, border: `2px solid ${borderColor}` }}>
        <div style={{ background: healthColor, borderRadius: '50%', padding: '15px', color: '#fff' }}>
          <HealthIcon size={36} />
        </div>
        <div>
          <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: healthColor }}>Chỉ số Sức Khỏe: Thanh khoản đang chiếm {liquidityRatio.toFixed(1)}%</h3>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-primary)', fontWeight: 500 }}>{healthMessage}</p>
        </div>
      </section>

      {/* FORECAST CHART */}
      <section style={{ marginTop: '20px' }}>
        <ForecastChart />
      </section>

      {/* BALANCE SHEET */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '40px' }}>
        
        {/* LIQUID CASH COLUMN */}
        <ExpandableColumn title="TIỀN CƠ ĐỘNG" amount={formatMoney(khaDung)} color="var(--accent-cyan)" defaultOpen={true}>
          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              Tiền mặt & Thẻ (Khả dụng)
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Sẵn sàng huy động và chi tiêu tức thời</p>
            {renderWallets('Khả dụng')}
          </section>
        </ExpandableColumn>

        {/* OTHER ASSETS COLUMN */}
        <ExpandableColumn title="TÀI SẢN TÍCH LŨY" amount={formatMoney(tichLuy + duThu + totalGoalsFund)} color="var(--text-green)" defaultOpen={true}>
          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              1. Tài sản Sinh lời
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Vàng, Sổ tiết kiệm (Tổng: <span style={{fontWeight: 700, color: 'var(--text-green)'}}>{formatMoney(tichLuy)}</span>)</p>
            {renderWallets('Tích lũy')}
          </section>

          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              2. Khoản Phải Thu
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Sắp nhận được (Tổng: <span style={{fontWeight: 700, color: 'var(--text-green)'}}>+{formatMoney(duThu)}</span>)</p>
            {renderWallets('Dự thu')}
          </section>
          
          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              3. Các Quỹ Mục Tiêu
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Đã phân bổ chờ giải ngân (Tổng: <span style={{fontWeight: 700, color: 'var(--text-green)'}}>{formatMoney(totalGoalsFund)}</span>)</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              {goals.length === 0 ? (
                <div className="text-secondary" style={{ fontStyle: 'italic', paddingLeft: '10px' }}>Chưa có quỹ mục tiêu...</div>
              ) : (
                goals.map(g => (
                  <div key={g.id} className="glass-card hover-glow" style={{ padding: '15px', borderRadius: '12px', borderLeft: `4px solid var(--accent-cyan)` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{g.icon} {g.name}</div>
                      <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{formatMoney(g.current_amount)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </ExpandableColumn>

        {/* LIABILITIES COLUMN */}
        <ExpandableColumn title="TIÊU SẢN & NỢ" amount={formatMoney(totalLiabilities)} color="var(--text-red)" defaultOpen={true}>
          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              1. Nợ ngắn hạn
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Các khoản phải chi (Tổng: <span style={{fontWeight: 700, color: 'var(--text-red)'}}>-{formatMoney(duKienChi)}</span>)</p>
            {renderWallets('Dự kiến chi')}
          </section>

          <section>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '5px', color: 'var(--text-primary)' }}>
              2. Nợ dài hạn (Dư nợ Ô tô)
            </h3>
            <p className="text-secondary" style={{ marginBottom: '20px', fontSize: '0.95rem' }}>Quản lý chi tiết tại tab Hồ Chứa</p>
            <div className="glass-card hover-glow" style={{ padding: '15px', borderRadius: '12px', borderLeft: `4px solid var(--text-red)` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>🚘 Gốc vay Ô tô</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-red)' }}>-{formatMoney(carDebt)}</div>
              </div>
            </div>
          </section>
        </ExpandableColumn>

      </div>
      
      {/* OTHER */}
      <section style={{ marginTop: '40px', borderTop: '1px solid var(--border-color)', paddingTop: '30px' }}>
        <h3 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '20px', color: 'var(--text-secondary)' }}>
          Ghi chú (Không tính vào Net Worth)
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '15px' }}>
          {accounts.filter(a => a.type === 'Ghi chú').map(acc => {
            const lastTx = allTransactions.find(t => t.account_id === acc.id || t.target_account_id === acc.id);
            return <WalletCard key={acc.id} account={acc} lastTxDate={lastTx?.date} />;
          })}
        </div>
      </section>

    </div>
  );
}
