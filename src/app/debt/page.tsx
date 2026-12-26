import { getAccounts } from '@/app/actions';
import DebtTracker from '@/components/DebtTracker';

export const dynamic = 'force-dynamic';

export default async function DebtPage() {
  const accounts = await getAccounts();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      <section>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px' }}>
          🤝 Sổ Nợ <span className="text-gradient">Thông Minh</span>
        </h1>
        <p className="text-secondary">
          Quản lý các khoản Phải Thu (Cho vay) và Phải Trả (Đi vay). Thanh toán nợ chỉ với 1 thao tác.
        </p>
      </section>

      <DebtTracker accounts={accounts} />
    </div>
  );
}
