import { getGoals } from '@/app/actions';
import GoalsManager from '@/components/GoalsManager';

export const dynamic = 'force-dynamic';

export default async function GoalsPage() {
  const goals = await getGoals();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      <div>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px' }}>
          🎯 Quỹ <span className="text-gradient">Mục Tiêu</span>
        </h1>
        <p className="text-secondary">
          Phân bổ tiền nhàn rỗi vào các "Chiếc hũ" để tự thưởng cho bản thân một cách có kế hoạch.
        </p>
      </div>

      <GoalsManager initialGoals={goals} />
    </div>
  );
}
