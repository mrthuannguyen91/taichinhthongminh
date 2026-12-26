import { db } from '../src/lib/firebase';

async function run() {
  const snapshot = await db.collection('transactions').where('type', '==', 'Thu').get();
  
  const txs: any[] = [];
  snapshot.forEach(doc => {
    const data = doc.data();
    const d = data.date?.toDate ? data.date.toDate() : new Date(data.date);
    txs.push({
      date: d,
      amount: data.amount,
      category: data.category,
      note: data.note || ''
    });
  });

  // Sort chronologically
  txs.sort((a, b) => a.date.getTime() - b.date.getTime());

  let currentMonth = '';
  let monthTotal = 0;
  
  console.log("# BÁO CÁO CHI TIẾT CÁC KHOẢN THU (2024 - NAY)\n");
  
  for (const tx of txs) {
    const m = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, '0')}`;
    if (m !== currentMonth) {
      if (currentMonth !== '') {
        console.log(`**Tổng tháng ${currentMonth}: ${monthTotal.toLocaleString('vi-VN')} đ**\n`);
      }
      currentMonth = m;
      monthTotal = 0;
      console.log(`## Tháng ${currentMonth}`);
      console.log(`| Ngày | Hạng mục | Số tiền | Ghi chú |`);
      console.log(`|---|---|---|---|`);
    }
    
    const day = String(tx.date.getDate()).padStart(2, '0');
    console.log(`| ${day}/${tx.date.getMonth() + 1}/${tx.date.getFullYear()} | ${tx.category} | ${tx.amount.toLocaleString('vi-VN')} đ | ${tx.note} |`);
    monthTotal += tx.amount;
  }
  
  if (currentMonth !== '') {
    console.log(`**Tổng tháng ${currentMonth}: ${monthTotal.toLocaleString('vi-VN')} đ**\n`);
  }
}

run().catch(console.error);
