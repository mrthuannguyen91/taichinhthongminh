import { getAllTransactionsForStats, getCarDebt, getAccounts } from '@/app/actions';
import WarRoomDashboard from '@/components/WarRoomDashboard';

export const metadata = {
  title: 'Phòng Tác Chiến AI - Tài Chính Thông Minh'
};

export const dynamic = 'force-dynamic';

export default async function WarRoomPage() {
  const transactions = await getAllTransactionsForStats();
  const currentDebt = await getCarDebt();

  // Lấy số dư thực tế từ các ví "Tích lũy" do anh Thuận đã khai báo trong Bảng điều khiển
  const accounts = await getAccounts();
  const tichLuyBalance = accounts
    .filter(a => a.type === 'Tích lũy' || a.name.toLowerCase().includes('hồ chứa'))
    .reduce((sum, a) => sum + (a.balance || 0), 0);
    
  const currentBufferBalance = tichLuyBalance;

  return (
    <div className="animate-fade-in" style={{ paddingBottom: '60px' }}>
      <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
        <span className="text-gradient" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          🧠 Cố Vấn AI (War Room)
        </span>
      </h1>
      <p style={{ color: 'var(--text-secondary)', marginBottom: '40px', fontSize: '1.1rem', maxWidth: '800px', lineHeight: 1.6 }}>
        Trung tâm đầu não phân tích dữ liệu và giả lập kịch bản tương lai. Đưa ra các quyết định chiến lược để tối ưu hóa đồng tiền và tất toán nợ nhanh nhất.
      </p>

      <WarRoomDashboard 
        historicalTransactions={transactions}
        currentDebt={currentDebt || 490000000}
        currentBufferBalance={currentBufferBalance}
      />
    </div>
  );
}
