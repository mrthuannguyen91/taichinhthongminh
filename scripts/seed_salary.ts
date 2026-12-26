import { db } from '../src/lib/firebase';

async function seed() {
  const accountsSnap = await db.collection('accounts').get();
  let accountId = accountsSnap.docs[0]?.id || 'dummy_account';
  
  accountsSnap.forEach(doc => {
    const name = doc.data().name.toLowerCase();
    if (name.includes('lương') || name.includes('thu nhập')) {
      accountId = doc.id;
    }
  });

  const data = [
    // 2024
    { year: 2024, month: 1, amount: 42265253 },
    { year: 2024, month: 2, amount: 24244421 },
    { year: 2024, month: 3, amount: 43474987 },
    { year: 2024, month: 4, amount: 7461634 },
    { year: 2024, month: 5, amount: 30132307 },
    { year: 2024, month: 6, amount: 14551500 },
    { year: 2024, month: 7, amount: 19155093 },
    { year: 2024, month: 8, amount: 23010901 },
    { year: 2024, month: 9, amount: 13223304 },
    { year: 2024, month: 10, amount: 20168267 },
    { year: 2024, month: 11, amount: 25659220 },
    { year: 2024, month: 12, amount: 40388017 },

    // 2025
    { year: 2025, month: 1, amount: 70118687 },
    { year: 2025, month: 2, amount: 19123836 },
    { year: 2025, month: 3, amount: 33234873 },
    { year: 2025, month: 4, amount: 20204402 },
    { year: 2025, month: 5, amount: 24612802 },
    { year: 2025, month: 6, amount: 45756629 },
    { year: 2025, month: 7, amount: 8521211 },
    { year: 2025, month: 8, amount: 14350921 },
    { year: 2025, month: 9, amount: 14604483 },
    { year: 2025, month: 10, amount: 15371619 },
    { year: 2025, month: 11, amount: 19478058 },
    { year: 2025, month: 12, amount: 46375979 },

    // 2026
    { year: 2026, month: 1, amount: 36493784 },
    { year: 2026, month: 2, amount: 54965653 },
    { year: 2026, month: 3, amount: 71140116 },
    { year: 2026, month: 4, amount: 27185544 },
    { year: 2026, month: 5, amount: 13337006 },
    { year: 2026, month: 6, amount: 6659681 },
    { year: 2026, month: 7, amount: 13898817 },
  ];

  const batch = db.batch();

  console.log(`Đang xóa các giao dịch Lương cũ (nếu có) để tránh trùng lặp...`);
  const oldSnap = await db.collection('transactions')
    .where('category', '==', 'Lương cơ bản')
    .get();
    
  oldSnap.forEach(doc => {
    batch.delete(doc.ref);
  });

  console.log(`Tiến hành bơm ${data.length} dòng thu nhập mới...`);
  for (const item of data) {
    const txRef = db.collection('transactions').doc();
    batch.set(txRef, {
      type: 'Thu',
      amount: item.amount,
      category: 'Lương cơ bản',
      account_id: accountId,
      note: `Lương tháng ${item.month}/${item.year} (Auto-Seeded)`,
      date: new Date(item.year, item.month - 1, 28)
    });
  }

  await batch.commit();
  console.log('✅ Đã bơm dữ liệu thành công!');
  process.exit(0);
}

seed().catch(console.error);
