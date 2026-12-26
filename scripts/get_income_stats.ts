import { db } from '../src/lib/firebase';

async function run() {
  const snapshot = await db.collection('transactions').where('type', '==', 'Thu').get();
  
  const stats: Record<string, number> = {};
  
  snapshot.forEach(doc => {
    const data = doc.data();
    if (data.category === 'Lương cơ bản') {
      const d = data.date?.toDate ? data.date.toDate() : new Date(data.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      if (!stats[key]) stats[key] = 0;
      stats[key] += data.amount;
    }
  });

  const sortedKeys = Object.keys(stats).sort();
  console.log("MONTHLY INCOME BREAKDOWN:");
  let total = 0;
  for (const k of sortedKeys) {
    console.log(`${k}: ${stats[k].toLocaleString('vi-VN')} VND`);
    total += stats[k];
  }
  console.log("TOTAL:", total.toLocaleString('vi-VN'), "VND");
}

run().catch(console.error);
