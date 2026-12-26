import { getBudgets, getAllTransactionsForStats, getAccounts } from '@/app/actions';
import BudgetManager from '@/components/BudgetManager';
import AIAdvisorBoard from '@/components/AIAdvisorBoard';
import StatsDashboard from '@/components/StatsDashboard';
import { getCarDebt } from '@/app/actions';

export const dynamic = 'force-dynamic';

export default async function BudgetPage() {
  const budgets = await getBudgets();
  const transactions = await getAllTransactionsForStats();
  const accounts = await getAccounts();
  const carDebt = await getCarDebt();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
      <section>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px' }}>
          🛡️ Kiểm Soát <span className="text-gradient">Chi Tiêu</span>
        </h1>
        <p className="text-secondary">
          Kiểm soát chi tiêu (Ngân Sách) và phân tích dòng tiền quá khứ (Thống Kê).
        </p>
      </section>

      <AIAdvisorBoard transactions={transactions} currentBudgets={budgets} carDebt={carDebt} />

      <BudgetManager initialBudgets={budgets} transactions={transactions} accounts={accounts} />
      
      <hr style={{ border: 0, borderTop: '1px solid var(--border-color)' }} />
      
      <section>
        <h2 style={{ fontSize: '1.8rem', fontWeight: 800, marginBottom: '20px' }}>
          📊 Phân Tích Dòng Tiền (Quá Khứ)
        </h2>
        <StatsDashboard transactions={transactions} />
      </section>
    </div>
  );
}
