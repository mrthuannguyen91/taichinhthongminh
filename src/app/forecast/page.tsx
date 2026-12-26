import ForecastDashboard from "@/components/ForecastDashboard";
import { getAllTransactionsForStats } from "@/app/actions";

export const dynamic = 'force-dynamic';

export default async function ForecastPage() {
  const transactions = await getAllTransactionsForStats();
  
  return (
    <div style={{ padding: '20px 0 60px' }}>
      <ForecastDashboard historicalTransactions={transactions} />
    </div>
  );
}
