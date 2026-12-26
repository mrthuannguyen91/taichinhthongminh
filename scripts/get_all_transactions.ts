import { db } from '../src/lib/firebase';

async function run() {
  const snapshot = await db.collection('transactions').get();
  
  const txs: any[] = [];
  snapshot.forEach(doc => {
    const data = doc.data();
    const d = data.date?.toDate ? data.date.toDate() : new Date(data.date);
    txs.push({
      date: d,
      type: data.type,
      amount: data.amount,
      category: data.category,
      note: data.note || ''
    });
  });

  // Sort chronologically
  txs.sort((a, b) => a.date.getTime() - b.date.getTime());

  let currentMonth = '';
  let monthThu = 0;
  let monthChi = 0;
  
  console.log("# BÁO CÁO CHI TIẾT GIAO DỊCH (2024 - NAY)\n");
  
  for (const tx of txs) {
    const m = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, '0')}`;
    if (m !== currentMonth) {
      if (currentMonth !== '') {
        console.log(`**Tổng Thu: +${monthThu.toLocaleString('vi-VN')} đ | Tổng Chi: -${monthChi.toLocaleString('vi-VN')} đ**\n`);
      }
      currentMonth = m;
      monthThu = 0;
      monthChi = 0;
      console.log(`## Tháng ${currentMonth}`);
      console.log(`| Ngày | Loại | Hạng mục | Số tiền | Ghi chú |`);
      console.log(`|---|---|---|---|---|`);
    }
    
    const day = String(tx.date.getDate()).padStart(2, '0');
    let sign = '';
    if (tx.type === 'Thu') {
      sign = '+';
      monthThu += tx.amount;
    } else if (tx.type === 'Chi') {
      sign = '-';
      monthChi += tx.amount;
    }
    
    console.log(`| ${day}/${tx.date.getMonth() + 1}/${tx.date.getFullYear()} | ${tx.type} | ${tx.category} | ${sign}${tx.amount.toLocaleString('vi-VN')} đ | ${tx.note} |`);
  }
  
  if (currentMonth !== '') {
    console.log(`**Tổng Thu: +${monthThu.toLocaleString('vi-VN')} đ | Tổng Chi: -${monthChi.toLocaleString('vi-VN')} đ**\n`);
  }
}

run().catch(console.error);
