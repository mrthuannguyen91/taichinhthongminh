import { db } from '../src/lib/firebase';

async function seedDetailed() {
  const accountsSnap = await db.collection('accounts').get();
  let accountId = accountsSnap.docs[0]?.id || 'dummy_account';
  
  accountsSnap.forEach(doc => {
    const name = doc.data().name.toLowerCase();
    if (name.includes('lương') || name.includes('thu nhập')) {
      accountId = doc.id;
    }
  });

  const detailedData = [
    // T8-2025 (Net: 14.350.921)
    { year: 2025, month: 8, cat: 'Chi lương V1 (sau thuế)', amount: 7791211 },
    { year: 2025, month: 8, cat: 'Chi lương V2', amount: 5864710 },
    { year: 2025, month: 8, cat: 'Chi tiền ăn ca', amount: 695000 },

    // T9-2025 (Net: 14.604.483)
    { year: 2025, month: 9, cat: 'Chi lương V1 (sau thuế)', amount: 7791210 },
    { year: 2025, month: 9, cat: 'Chi lương V2', amount: 6083273 },
    { year: 2025, month: 9, cat: 'Chi tiền ăn ca', amount: 730000 },

    // T10-2025 (Net: 15.371.619)
    { year: 2025, month: 10, cat: 'Chi lương V1 (sau thuế)', amount: 7791211 },
    { year: 2025, month: 10, cat: 'Chi lương V2', amount: 6850408 },
    { year: 2025, month: 10, cat: 'Chi tiền ăn ca', amount: 730000 },

    // T11-2025 (Net: 19.478.058)
    { year: 2025, month: 11, cat: 'Chi lương V1 (sau thuế)', amount: 7791211 },
    { year: 2025, month: 11, cat: 'Chi lương V2', amount: 6722248 },
    { year: 2025, month: 11, cat: 'Chi tiền ăn ca', amount: 730000 },
    { year: 2025, month: 11, cat: 'Chi tiền lương bổ sung', amount: 4234599 },

    // T12-2025 (Net: 46.375.979)
    { year: 2025, month: 12, cat: 'Chi lương V1 (sau thuế)', amount: 7791211 },
    { year: 2025, month: 12, cat: 'Chi lương V2', amount: 5365455 },
    { year: 2025, month: 12, cat: 'Chi tiền ăn ca', amount: 730000 },
    { year: 2025, month: 12, cat: 'Chi tiền an toàn điện', amount: 16053000 },
    { year: 2025, month: 12, cat: 'Chi phí SXKD (bão lụt, v.v...)', amount: 10084095 },
    { year: 2025, month: 12, cat: 'Chi từ quỹ khen thưởng', amount: 700000 },
    { year: 2025, month: 12, cat: 'Chi từ quỹ phúc lợi', amount: 2000000 },
    { year: 2025, month: 12, cat: 'Chi tiền SXK', amount: 3652218 },

    // T1-2026 (Net: 36.493.784)
    { year: 2026, month: 1, cat: 'Chi lương V2', amount: 4585625 },
    { year: 2026, month: 1, cat: 'Chi bổ sung đợt 1', amount: 11183249 },
    { year: 2026, month: 1, cat: 'Chi bổ sung đợt 2', amount: 9204506 },
    { year: 2026, month: 1, cat: 'Chi bổ sung đợt 3', amount: 10370223 },
    { year: 2026, month: 1, cat: 'Chi hỗ trợ Hội nghị NLĐ', amount: 1000000 },
    { year: 2026, month: 1, cat: 'Chi tiền SXK', amount: 150181 },
  ];

  const batch = db.batch();

  // Delete old generic records for these specific months
  const oldSnap = await db.collection('transactions')
    .where('category', '==', 'Lương cơ bản')
    .get();
    
  oldSnap.forEach(doc => {
    const data = doc.data();
    const d = data.date.toDate();
    const month = d.getMonth() + 1;
    const year = d.getFullYear();
    if ((year === 2025 && month >= 8 && month <= 12) || (year === 2026 && month === 1)) {
        batch.delete(doc.ref);
    }
  });

  for (const item of detailedData) {
    const txRef = db.collection('transactions').doc();
    batch.set(txRef, {
      type: 'Thu',
      amount: item.amount,
      category: item.cat,
      account_id: accountId,
      note: `Dữ liệu bóc tách từ PDF`,
      date: new Date(item.year, item.month - 1, 28)
    });
  }

  await batch.commit();
  console.log('Đã bơm dữ liệu chi tiết thành công!');
  process.exit(0);
}

seedDetailed().catch(console.error);
