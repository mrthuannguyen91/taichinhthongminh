import { getTransactions, getAccounts, getBudgets } from '@/app/actions';
import LedgerManager from '@/components/LedgerManager';
import ExcelEditor from '@/components/ExcelEditor';
import Link from 'next/link';
import { FileEdit, TableProperties } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function LedgerPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const resolvedParams = await searchParams;
  const mode = resolvedParams.mode || 'form';
  const transactions = await getTransactions();
  const accounts = await getAccounts();
  const budgets = await getBudgets();
  const customCategories = Array.from(new Set(transactions.map((t: any) => t.category))).filter(Boolean) as string[];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '40px', paddingBottom: '60px' }}>
      <section className="animate-fade-in">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '15px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800 }}>
            📝 Sổ Kế Toán
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', padding: '5px', gap: '5px' }}>
            <a href="/ledger" className={`btn ${mode !== 'excel' ? 'btn-primary' : ''}`} style={{ padding: '8px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: mode !== 'excel' ? '#fff' : 'var(--text-secondary)', textDecoration: 'none' }}>
              <FileEdit size={18} /> Ghi Chép
            </a>
            <a href="/ledger?mode=excel" className={`btn ${mode === 'excel' ? 'btn-primary' : ''}`} style={{ padding: '8px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', color: mode === 'excel' ? '#fff' : 'var(--text-secondary)', textDecoration: 'none' }}>
              <TableProperties size={18} /> Chế Độ Excel
            </a>
          </div>
        </div>
        
        {mode === 'excel' ? (
          <ExcelEditor />
        ) : (
          <LedgerManager transactions={transactions} accounts={accounts} budgets={budgets} customCategories={customCategories} />
        )}
      </section>
    </div>
  );
}
