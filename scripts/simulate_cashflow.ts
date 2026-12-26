import { db } from '../src/lib/firebase';

async function run() {
  const snapshot = await db.collection('transactions').where('type', '==', 'Thu').get();
  
  const incomes: any[] = [];
  snapshot.forEach(doc => {
    const data = doc.data();
    const d = data.date?.toDate ? data.date.toDate() : new Date(data.date);
    incomes.push({ date: d, amount: data.amount });
  });

  incomes.sort((a, b) => a.date.getTime() - b.date.getTime());

  let bufferBalance = 0;
  console.log("# BÁO CÁO DÒNG TIỀN CHI TIẾT (2024 - THÁNG 7/2026)\n");
  
  console.log("Cơ chế tự động: Mỗi tháng cố định rút 14.000.000 đ (7tr nợ Ô tô + 7tr Sinh hoạt). Dư thì cất Hồ chứa, Thiếu thì rút Hồ chứa bù vào.\n");

  for (const inc of incomes) {
    const month = `${inc.date.getFullYear()}-${String(inc.date.getMonth() + 1).padStart(2, '0')}`;
    const income = inc.amount;
    const fixedOutflow = 14000000;
    const carLoan = 7000000;
    const living = 7000000;
    
    let bufferChange = income - fixedOutflow;
    bufferBalance += bufferChange;

    console.log(`## Tháng ${month}`);
    console.log(`- **Thu nhập (Lương):** +${income.toLocaleString('vi-VN')} đ`);
    console.log(`- **Chi phí cố định:** -${fixedOutflow.toLocaleString('vi-VN')} đ`);
    console.log(`  - *Trả nợ Ô tô:* 7.000.000 đ`);
    console.log(`  - *Sinh hoạt gia đình:* 7.000.000 đ`);
    
    if (bufferChange > 0) {
      console.log(`- **Thặng dư:** +${bufferChange.toLocaleString('vi-VN')} đ ➡️ *Tự động nạp vào Hồ chứa*`);
    } else if (bufferChange < 0) {
      console.log(`- **Thiếu hụt:** ${bufferChange.toLocaleString('vi-VN')} đ ⚠️ *Tự động rút từ Hồ chứa để bù đắp*`);
    } else {
      console.log(`- **Thặng dư/Thiếu hụt:** 0 đ (Vừa đủ)`);
    }
    
    console.log(`- **SỐ DƯ HỒ CHỨA CUỐI THÁNG:** **${bufferBalance.toLocaleString('vi-VN')} đ**\n`);
  }
}

run().catch(console.error);
