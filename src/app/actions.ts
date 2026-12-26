'use server';

import { db } from '@/lib/firebase';
import { revalidatePath } from 'next/cache';
import { analyzeTransactionNLP } from '@/lib/nlpEngine';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

export interface Account {
  id: string;
  name: string;
  type: string;
  balance: number;
  group?: string;
  formula?: string;
  note?: string;
}

export interface Transaction {
  id?: string;
  date: string | any;
  amount: number;
  type: string;
  category: string;
  note?: string;
  account_id?: string;
  target_account_id?: string;
  tags?: string[];
  payees?: string[];
  sub_transactions?: any[];
  [key: string]: any;
}

export interface Snapshot {
  id: string;
  timestamp: string; // ISO string
  netWorth: number;
  shortTermNetWorth: number;
  deltaNetWorth: number;
  deltaShortTerm: number;
  note: string;
}

export async function getAccounts(): Promise<Account[]> {
  const snapshot = await db.collection('accounts').get();
  const accounts: Account[] = [];
  snapshot.forEach((doc: any) => {
    const data = doc.data();
    accounts.push({
      id: doc.id,
      name: data.name || '',
      type: data.type || '',
      balance: data.balance || 0,
      group: data.group || '',
      formula: data.formula || '',
      note: data.note || ''
    });
  });
  return accounts;
}

export async function getSnapshots(): Promise<Snapshot[]> {
  const querySnapshot = await db.collection('snapshots').orderBy('timestamp', 'desc').get();
  const snaps: Snapshot[] = [];
  querySnapshot.forEach((doc: any) => {
    const data = doc.data();
    snaps.push({
      id: doc.id,
      timestamp: data.timestamp || '',
      netWorth: data.netWorth || 0,
      shortTermNetWorth: data.shortTermNetWorth || 0,
      deltaNetWorth: data.deltaNetWorth || 0,
      deltaShortTerm: data.deltaShortTerm || 0,
      note: data.note || ''
    });
  });
  return snaps;
}

export async function createSnapshot(netWorth: number, shortTermNetWorth: number, deltaNetWorth: number, deltaShortTerm: number, note: string) {
  await db.collection('snapshots').add({
    timestamp: new Date().toISOString(),
    netWorth,
    shortTermNetWorth,
    deltaNetWorth,
    deltaShortTerm,
    note
  });
  revalidatePath('/');
  return { success: true };
}

export async function updateBalance(
  accountId: string, 
  amountChange: number, 
  reason: string = "Quick Edit",
  action_type: 'valuation' | 'liability_fee' | 'cashflow' = 'valuation',
  is_realized: boolean = false,
  category: string = 'Điều chỉnh nhanh'
) {
  if (amountChange === 0) return { success: true };
  
  // Check account type to determine transaction type
  const accSnap = await db.collection('accounts').doc(accountId).get();
  let accType = 'asset';
  if (accSnap.exists) {
    accType = accSnap.data()?.type || 'asset';
  }

  // Tăng tài sản -> Thu. Tăng nợ -> Chi (vì làm giảm net worth hoặc dùng để mua sắm)
  let txType = amountChange >= 0 ? 'Thu' : 'Chi';
  if (accType === 'liability' || accType === 'credit_card' || accType === 'credit') {
    txType = amountChange >= 0 ? 'Chi' : 'Thu';
  }

  await addTransaction({
    type: txType,
    amount: Math.abs(amountChange),
    category: category,
    account_id: accountId,
    note: reason,
    date: new Date(),
    action_type,
    is_realized
  });

  return { success: true };
}

export async function getCarDebt(): Promise<number> {
  const doc = await db.collection('settings').doc('car_loan').get();
  if (doc.exists) {
    return doc.data()?.current_debt || 490000000;
  }
  return 490000000;
}

export async function payCarDebt(accountId: string, amount: number) {
  const principalReduction = amount / 1.05;
  const penaltyFee = amount - principalReduction;
  
  const currentDebt = await getCarDebt();
  const simulatedDebt = currentDebt - principalReduction;

  await db.collection('settings').doc('car_loan').update({ current_debt: simulatedDebt });
  
  // Tự trừ tiền từ ví nguồn
  const accRef = db.collection('accounts').doc(accountId);
  const accSnap = await accRef.get();
  if (accSnap.exists) {
    const data = accSnap.data();
    const newBalance = (data?.balance || 0) - amount;
    await accRef.update({ balance: newBalance });
  }

  // Ghi log giao dịch chuẩn mực (Không dùng Điều chỉnh nhanh)
  await db.collection('transactions').add({
    type: 'Chi',
    amount: amount,
    category: 'Trả nợ',
    account_id: accountId,
    note: 'Trả nợ xe Veloz (Bao gồm 5% phí phạt)',
    date: new Date()
  });
  
  await db.collection('payments').add({
    paid_amount: amount,
    penalty_fee: penaltyFee,
    principal_reduction: principalReduction,
    remaining_debt: simulatedDebt,
    date: new Date()
  });

  revalidatePath('/buffer');
  revalidatePath('/ledger');
  revalidatePath('/budget');
  revalidatePath('/');
  return { success: true, simulatedDebt };
}

export async function getBufferAccount(): Promise<Account> {
  const snapshot = await db.collection('accounts').where('name', '==', 'Hồ Chứa Ô tô').get();
  if (!snapshot.empty) {
    const doc = snapshot.docs[0];
    const data = doc.data();
    return { id: doc.id, name: data.name, type: data.type, balance: data.balance };
  } else {
    // Tự động tạo nếu chưa có
    const newAccRef = await db.collection('accounts').add({
      name: 'Hồ Chứa Ô tô',
      type: 'Tích lũy',
      balance: 0
    });
    return { id: newAccRef.id, name: 'Hồ Chứa Ô tô', type: 'Tích lũy', balance: 0 };
  }
}

export async function getBufferData() {
  const bufferAcc = await getBufferAccount();
  return { bufferFund: bufferAcc.balance };
}

export async function pumpToBuffer(amount: number, sourceAccountId: string) {
  // Trừ tiền ở ví nguồn
  const sourceRef = db.collection('accounts').doc(sourceAccountId);
  const sourceSnap = await sourceRef.get();
  if (!sourceSnap.exists) return { success: false, error: 'Không tìm thấy ví nguồn' };
  
  const sourceBalance = sourceSnap.data()?.balance || 0;
  if (sourceBalance < amount) return { success: false, error: 'Ví nguồn không đủ số dư để bơm' };
  
  await sourceRef.update({ balance: sourceBalance - amount });

  // Cộng tiền vào Hồ Chứa
  const bufferAcc = await getBufferAccount();
  const newBalance = bufferAcc.balance + amount;
  
  await db.collection('accounts').doc(bufferAcc.id).update({ balance: newBalance });
  
  // Ghi log giao dịch (Chuyển khoản)
  await db.collection('transactions').add({
    type: 'Chuyển khoản',
    amount: amount,
    category: 'Đổ Thặng Dư Ngân Sách',
    account_id: sourceAccountId,
    target_account_id: bufferAcc.id,
    note: 'Bơm thặng dư từ Kế hoạch Ngân sách vào Hồ Chứa',
    date: new Date()
  });

  revalidatePath('/buffer');
  revalidatePath('/budget');
  revalidatePath('/');
  return { success: true };
}

export async function getTransactions() {
  const snapshot = await db.collection('transactions').orderBy('date', 'desc').limit(150).get();
  const txs: any[] = [];
  const SYSTEM_START_DATE = new Date('2026-08-01T00:00:00Z');

  snapshot.forEach((doc: any) => {
    const data = doc.data();
    const txDate = data.date?.toDate ? data.date.toDate() : new Date(data.date);
    
    // Apply on-the-fly NLP if missing
    let nlpTags = data.tags || [];
    let nlpPayees = data.payees || [];
    if (!data.tags || data.tags.length === 0) {
      const nlpResult = analyzeTransactionNLP(data.note, data.category, data.type);
      nlpTags = nlpResult.tags;
      nlpPayees = nlpResult.payees;
    }

    // Ẩn các giao dịch lịch sử giả lập (trước tháng 8/2026) khỏi Sổ Kế Toán hàng ngày
    if (txDate >= SYSTEM_START_DATE) {
      txs.push({
        id: doc.id,
        ...data,
        tags: nlpTags,
        payees: nlpPayees,
        date: txDate.toISOString()
      });
    }
  });
  return txs.slice(0, 50);
}

export async function getAllHistoricalTransactions() {
  const snapshot = await db.collection('transactions').orderBy('date', 'desc').limit(500).get();
  const txs: any[] = [];
  
  snapshot.forEach((doc: any) => {
    const data = doc.data();
    const txDate = data.date?.toDate ? data.date.toDate() : new Date(data.date);

    // Apply on-the-fly NLP if missing
    let nlpTags = data.tags || [];
    let nlpPayees = data.payees || [];
    if (!data.tags || data.tags.length === 0) {
      const nlpResult = analyzeTransactionNLP(data.note, data.category, data.type);
      nlpTags = nlpResult.tags;
      nlpPayees = nlpResult.payees;
    }

    txs.push({
      id: doc.id,
      ...data,
      tags: nlpTags,
      payees: nlpPayees,
      date: txDate.toISOString()
    });
  });
  return txs;
}

export async function syncAccounts(accountsToSync: Partial<Account>[]) {
  const batch = db.batch();
  let updatedCount = 0;
  let addedCount = 0;

  for (const acc of accountsToSync) {
    if (!acc.name || !acc.type) continue;
    
    if (acc.id) {
      // Update existing
      const ref = db.collection('accounts').doc(acc.id);
      batch.update(ref, {
        name: acc.name,
        type: acc.type,
        balance: acc.balance || 0,
        group: acc.group || '',
        formula: acc.formula || '',
        note: acc.note || ''
      });
      updatedCount++;
    } else {
      // Add new
      const ref = db.collection('accounts').doc();
      batch.set(ref, {
        name: acc.name,
        type: acc.type,
        balance: acc.balance || 0,
        group: acc.group || '',
        formula: acc.formula || '',
        note: acc.note || ''
      });
      addedCount++;
    }
  }

  await batch.commit();
  revalidatePath('/');
  revalidatePath('/editor');
  revalidatePath('/arrange');
  return { success: true, updatedCount, addedCount };
}

export async function updateAccountGroup(accountId: string, newGroup: string) {
  await db.collection('accounts').doc(accountId).update({ group: newGroup });
  revalidatePath('/');
  revalidatePath('/editor');
  return { success: true };
}

export async function deleteAccount(accountId: string) {
  await db.collection('accounts').doc(accountId).delete();
  revalidatePath('/');
  revalidatePath('/editor');
  return { success: true };
}

export async function addTransaction(data: {
  type: string;
  amount: number;
  category: string;
  account_id: string;
  target_account_id?: string;
  note: string;
  date: Date;
  action_type?: 'cashflow' | 'transfer' | 'valuation' | 'liability_fee';
  is_realized?: boolean;
  metadata?: any;
  tags?: string[];
  payees?: string[];
  attachments?: string[];
  sub_transactions?: any[];
}) {
  const batch = db.batch();
  const txRef = db.collection('transactions').doc();
  
  const accRef = db.collection('accounts').doc(data.account_id);
  const accSnap = await accRef.get();
  const accBalance = accSnap.data()?.balance || 0;
  const accType = accSnap.data()?.type;
  
  let newAccBalance = accBalance;
  let newTargetBalance = 0;

  if (data.type === 'Thu') {
    newAccBalance = accBalance + data.amount;
    batch.update(accRef, { balance: newAccBalance });
  } else if (data.type === 'Chi') {
    newAccBalance = accBalance - data.amount;
    batch.update(accRef, { balance: newAccBalance });
  } else if (data.type === 'Chuyển khoản' && data.target_account_id) {
    if (accType === 'Dự kiến chi' || accType === 'Dự thu') {
      newAccBalance = accBalance + data.amount; // Borrowing more or lending more
    } else {
      newAccBalance = accBalance - data.amount;
    }
    batch.update(accRef, { balance: newAccBalance });

    const targetRef = db.collection('accounts').doc(data.target_account_id);
    const targetSnap = await targetRef.get();
    const targetType = targetSnap.data()?.type;
    const targetBalance = targetSnap.data()?.balance || 0;
    
    if (targetType === 'Dự kiến chi' || targetType === 'Dự thu') {
      newTargetBalance = targetBalance - data.amount; // Paying debt or collecting receivable
    } else {
      newTargetBalance = targetBalance + data.amount;
    }
    batch.update(targetRef, { balance: newTargetBalance });
  }

  batch.set(txRef, {
    type: data.type,
    amount: data.amount,
    category: data.category,
    account_id: data.account_id,
    target_account_id: data.target_account_id || null,
    note: data.note,
    date: data.date,
    action_type: data.action_type || (data.type === 'Chuyển khoản' ? 'transfer' : 'cashflow'),
    is_realized: data.is_realized !== undefined ? data.is_realized : true,
    balance_after_source: newAccBalance,
    balance_after_target: data.target_account_id ? newTargetBalance : null,
    metadata: data.metadata || null,
    tags: data.tags || [],
    payees: data.payees || [],
    attachments: data.attachments || [],
    sub_transactions: data.sub_transactions || []
  });

  await batch.commit();
  revalidatePath('/');
  revalidatePath('/ledger');
  revalidatePath('/buffer');
  return { success: true };
}

export async function createNewDebt(
  name: string,
  type: 'Dự thu' | 'Dự kiến chi',
  amount: number,
  sourceAccountId: string,
  note: string
) {
  const newAccRef = db.collection('accounts').doc();
  await newAccRef.set({
    name,
    type,
    balance: 0,
    note
  });

  if (amount > 0 && sourceAccountId) {
    await addTransaction({
      type: 'Chuyển khoản',
      amount,
      category: type === 'Dự thu' ? 'Cho vay' : 'Đi vay',
      account_id: sourceAccountId,
      target_account_id: newAccRef.id,
      note: note || `Khởi tạo khoản ${type === 'Dự thu' ? 'cho vay' : 'vay'} mới`,
      date: new Date()
    });
  }

  revalidatePath('/debt');
  revalidatePath('/');
  return { success: true, accountId: newAccRef.id };
}

export async function deleteTransaction(txId: string) {
  const txRef = db.collection('transactions').doc(txId);
  const txSnap = await txRef.get();
  if (!txSnap.exists) return { success: false, error: 'Transaction not found' };
  
  const data = txSnap.data()!;

  // KHÓA XÓA GIAO DỊCH HỆ THỐNG
  const isSystemTransaction = 
    data.category === 'Trả nợ' || 
    data.category === 'Tài trợ Hũ Mục Tiêu' || 
    (data.note && data.note.includes('Hoàn trả từ việc hủy Hũ Mục Tiêu'));

  if (isSystemTransaction) {
    return { success: false, error: 'HỆ THỐNG TỪ CHỐI: Đây là giao dịch được tạo tự động từ hệ thống. Bạn không thể xóa thủ công để tránh sai lệch Dư Nợ và Quỹ Mục Tiêu!' };
  }

  const batch = db.batch();
  
  // Hoàn trả (Reverse)
  const accRef = db.collection('accounts').doc(data.account_id);
  const accSnap = await accRef.get();
  const accBalance = accSnap.data()?.balance || 0;

  if (data.type === 'Thu') {
    batch.update(accRef, { balance: accBalance - data.amount });
  } else if (data.type === 'Chi') {
    batch.update(accRef, { balance: accBalance + data.amount });
  } else if (data.type === 'Chuyển khoản' && data.target_account_id) {
    batch.update(accRef, { balance: accBalance + data.amount });
    const targetRef = db.collection('accounts').doc(data.target_account_id);
    const targetSnap = await targetRef.get();
    const targetBalance = targetSnap.data()?.balance || 0;
    batch.update(targetRef, { balance: targetBalance - data.amount });
  }

  batch.delete(txRef);
  await batch.commit();
  revalidatePath('/');
  revalidatePath('/ledger');
  revalidatePath('/buffer');
  return { success: true };
}

export async function getAllTransactionsForStats() {
  const snapshot = await db.collection('transactions').orderBy('date', 'desc').get();
  const txs: any[] = [];
  snapshot.forEach((doc: any) => {
    const data = doc.data();
    txs.push({
      id: doc.id,
      ...data,
      date: data.date?.toDate().toISOString() || new Date().toISOString()
    });
  });
  return txs;
}

export async function getBudgets(): Promise<Record<string, number>> {
  const doc = await db.collection('settings').doc('budgets').get();
  if (doc.exists) {
    return doc.data() || {};
  }
  return {
    "Xăng xe đi lại": 2000000,
    "Tiêu vặt cá nhân": 2000000,
    "Phụ vợ (2 bé)": 2000000,
    "Dự phòng nuôi xe": 1000000
  };
}

export async function updateBudgets(budgets: Record<string, number>) {
  await db.collection('settings').doc('budgets').set(budgets, { merge: true });
  revalidatePath('/budget');
  return { success: true };
}

// ---------------- GOALS (QUỸ MỤC TIÊU) ----------------
export interface Goal {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string;
  icon: string;
  status: 'active' | 'completed';
}

export async function getGoals(): Promise<Goal[]> {
  const snapshot = await db.collection('goals').orderBy('deadline', 'asc').get();
  const goals: Goal[] = [];
  snapshot.forEach(doc => {
    goals.push({ id: doc.id, ...doc.data() } as Goal);
  });
  return goals;
}

export async function addGoal(goalData: Omit<Goal, 'id' | 'status' | 'current_amount'>) {
  await db.collection('goals').add({
    ...goalData,
    current_amount: 0,
    status: 'active'
  });
  revalidatePath('/goals');
  return { success: true };
}

export async function fundGoal(goalId: string, additionalAmount: number) {
  const docRef = db.collection('goals').doc(goalId);
  const doc = await docRef.get();
  if (!doc.exists) throw new Error('Goal not found');
  
  // Trừ tiền từ Hồ Chứa
  const bufferAcc = await getBufferAccount();
  if (bufferAcc.balance < additionalAmount) {
    return { success: false, error: 'Hồ Chứa không đủ tiền để tài trợ mục tiêu này!' };
  }
  
  const newBufferBalance = bufferAcc.balance - additionalAmount;
  await db.collection('accounts').doc(bufferAcc.id).update({ balance: newBufferBalance });
  
  // Ghi log giao dịch xuất tiền
  await db.collection('transactions').add({
    type: 'Chuyển khoản',
    amount: additionalAmount,
    category: 'Tài trợ Hũ Mục Tiêu',
    account_id: bufferAcc.id,
    note: `Chuyển tiền vào Hũ: ${doc.data()?.name || 'Mục tiêu'}`,
    date: new Date()
  });

  // Tăng tiền trong Hũ mục tiêu
  const current = doc.data()?.current_amount || 0;
  const target = doc.data()?.target_amount || 0;
  const newAmount = current + additionalAmount;
  
  await docRef.update({
    current_amount: newAmount,
    status: newAmount >= target ? 'completed' : 'active'
  });
  
  revalidatePath('/goals');
  revalidatePath('/buffer');
  revalidatePath('/');
  return { success: true };
}

export async function deleteGoal(goalId: string) {
  const goalRef = db.collection('goals').doc(goalId);
  const goalSnap = await goalRef.get();
  
  if (goalSnap.exists) {
    const data = goalSnap.data();
    const amountToReturn = data?.current_amount || 0;
    const goalName = data?.name || 'Mục tiêu không tên';

    if (amountToReturn > 0) {
      const bufferAcc = await getBufferAccount();
      const newBufferBalance = bufferAcc.balance + amountToReturn;
      
      const batch = db.batch();
      
      // Hoàn tiền về Hồ chứa
      batch.update(db.collection('accounts').doc(bufferAcc.id), { balance: newBufferBalance });
      
      // Ghi log giao dịch để minh bạch
      const txRef = db.collection('transactions').doc();
      batch.set(txRef, {
        type: 'Chuyển khoản',
        amount: amountToReturn,
        category: 'Thu nhập khác',
        account_id: bufferAcc.id,
        note: `Hoàn trả từ việc hủy Hũ Mục Tiêu: ${goalName}`,
        date: new Date()
      });

      // Xóa Hũ
      batch.delete(goalRef);
      await batch.commit();
    } else {
      await goalRef.delete();
    }
  }

  revalidatePath('/goals');
  revalidatePath('/buffer');
  revalidatePath('/ledger');
  revalidatePath('/');
  return { success: true };
}

export async function settleDebt(debtAccountId: string, targetAccountId: string, amount: number, debtType: string, categoryName: string) {
  const batch = db.batch();
  
  const debtRef = db.collection('accounts').doc(debtAccountId);
  const debtSnap = await debtRef.get();
  if (!debtSnap.exists) return { success: false, error: 'Khoản nợ không tồn tại' };
  const currentDebt = debtSnap.data()?.balance || 0;
  
  const targetRef = db.collection('accounts').doc(targetAccountId);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) return { success: false, error: 'Ví đích không tồn tại' };
  const targetBalance = targetSnap.data()?.balance || 0;

  // Nếu là Dự thu (Tiền mình thu về)
  if (debtType === 'Dự thu') {
    const newDebtBalance = currentDebt < 0 ? currentDebt + amount : currentDebt - amount;
    batch.update(debtRef, { balance: newDebtBalance });
    batch.update(targetRef, { balance: targetBalance + amount });
    
    const txRef = db.collection('transactions').doc();
    batch.set(txRef, {
      type: 'Thu',
      amount: amount,
      category: categoryName,
      account_id: targetAccountId,
      note: `Thu hồi nợ từ: ${debtSnap.data()?.name}`,
      date: new Date()
    });
  } 
  // Nếu là Dự kiến chi (Mình trả nợ)
  else if (debtType === 'Dự kiến chi') {
    const newDebtBalance = currentDebt < 0 ? currentDebt + amount : currentDebt - amount;
    batch.update(debtRef, { balance: newDebtBalance });
    batch.update(targetRef, { balance: targetBalance - amount });
    
    const txRef = db.collection('transactions').doc();
    batch.set(txRef, {
      type: 'Chi',
      amount: amount,
      category: categoryName,
      account_id: targetAccountId,
      note: `Thanh toán nợ cho: ${debtSnap.data()?.name}`,
      date: new Date()
    });
  }

  await batch.commit();
  revalidatePath('/debt');
  revalidatePath('/ledger');
  revalidatePath('/');
  return { success: true };
}

export async function smartSearch(query: string) {
  const allTxs = await getAllHistoricalTransactions();
  
  if (!query || query.trim() === '') {
    return { transactions: [], summary: null };
  }

  // Import the engine dynamically or use require so it works nicely in Server Actions
  const { applySearchFilter } = await import('@/lib/searchEngine');
  
  const filtered = applySearchFilter(allTxs, query);

  // Compute Summary
  let totalThu = 0;
  let totalChi = 0;

  filtered.forEach(tx => {
    if (tx.type === 'Thu') totalThu += tx.amount;
    else if (tx.type === 'Chi') totalChi += tx.amount;
  });

  const total = totalThu - totalChi;

  return {
    transactions: filtered,
    summary: {
      count: filtered.length,
      total,
      totalThu,
      totalChi
    }
  };
}

// -------------------------------------------------------------
// AI INTEGRATION
// -------------------------------------------------------------

export async function generateAITags(note: string, category: string, type: string) {
  let apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    try {
      const envPath = path.join(process.cwd(), '.env.local');
      if (fs.existsSync(envPath)) {
        const envContent = fs.readFileSync(envPath, 'utf8');
        const match = envContent.match(/GEMINI_API_KEY=(.*)/);
        if (match) apiKey = match[1].trim();
      }
    } catch (e) {
      console.error("Lỗi đọc file env:", e);
    }
  }

  const getFallbackTags = () => {
    if (category && category !== 'Điều chỉnh nhanh' && category.toLowerCase() !== 'test') {
      return [category.split('/')[0].trim()];
    }
    return ['Khác'];
  };

  if (!apiKey || !note.trim()) {
    return { tags: getFallbackTags(), payees: [] };
  }
  
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
Bạn là một chuyên gia Kế toán cá nhân (AI Financial Tagger) thông minh nhất thế giới. 
Nhiệm vụ của bạn là đọc "Ghi chú" giao dịch và gán Thẻ (Tags) & Đối tượng (Payees) một cách bao quát cho hàng tỷ tình huống đời sống khác nhau.

🎯 NGUYÊN TẮC CỐT LÕI (Cho mọi trường hợp):
1. TƯ DUY BẢN CHẤT: Tập trung 100% vào ý nghĩa của "Ghi chú". Bỏ qua các từ ngữ chung chung của "Loại" hay "Danh mục" nếu Ghi chú đã nêu rõ sự việc.
2. KỸ NĂNG KHÁI QUÁT HÓA (Tags):
   - Luôn suy luận ra NHÓM NGÀNH hoặc MỤC ĐÍCH bao trùm của giao dịch.
   - Ví dụ: "iPhone 15" -> ["Điện thoại", "Công nghệ"]
   - Ví dụ: "Đi nhậu với sếp" -> ["Ăn uống", "Giao tiếp"]
   - Ví dụ: "Truyền nước biển" -> ["Sức khỏe", "Y tế"]
   - Ví dụ: "Vé máy bay đi Thái" -> ["Di chuyển", "Du lịch"]
   - Trả về từ 1 đến 3 thẻ ngắn gọn (1-3 từ). Viết hoa chữ cái đầu. Tuyệt đối không dùng ký hiệu #.
3. KỸ NĂNG BÓC TÁCH ĐỐI TƯỢNG (Payees):
   - Đối tượng là CON NGƯỜI, CỬA HÀNG, TỔ CHỨC (Vd: "Shopee", "Vợ", "Công ty", "Bệnh viện").
   - Nếu ghi chú có nhắc đến ai/cơ sở nào, đưa vào Payees. TUYỆT ĐỐI không lấy tên đồ vật làm Payee. Không có thì để mảng rỗng [].

📦 ĐẦU VÀO HIỆN TẠI:
- Ghi chú cốt lõi: "${note}"
- Danh mục phụ trợ (Chỉ tham khảo nếu ghi chú quá mờ nhạt, NẾU DANH MỤC LÀ "Test" THÌ HÃY BỎ QUA NÓ): ${category}

Chỉ trả về MỘT chuỗi JSON thuần túy hợp lệ, KHÔNG bọc cú pháp markdown.
Ví dụ định dạng chuẩn: {"tags": ["Du lịch", "Khách sạn"], "payees": ["Agoda"]}
LUÔN LUÔN PHẢI TRẢ VỀ ÍT NHẤT 1 TAG BẤT KỲ, KHÔNG ĐƯỢC ĐỂ TRỐNG MẢNG TAGS.
`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    if (response.text) {
      let rawText = response.text.trim();
      if (rawText.startsWith('```')) {
        rawText = rawText.replace(/^```(json)?\n/, '').replace(/\n```$/, '');
      }
      const data = JSON.parse(rawText);
      let extractedTags: string[] = [];
      let extractedPayees: string[] = [];
      
      if (Array.isArray(data.tags)) extractedTags = data.tags;
      else if (typeof data.tags === 'string') extractedTags = [data.tags];
      
      if (Array.isArray(data.payees)) extractedPayees = data.payees;
      else if (typeof data.payees === 'string') extractedPayees = [data.payees];

      let tags = extractedTags.filter(t => t && t.toLowerCase() !== 'test' && t.toLowerCase() !== 'chi' && t.toLowerCase() !== 'thu');
      let payees = extractedPayees.filter(p => p);
      
      if (tags.length === 0) {
        tags = getFallbackTags();
      }
      
      return { tags, payees };
    }
  } catch (error: any) {
    console.error("Lỗi khi gọi Gemini AI:", error);
    return { tags: ['Lỗi: ' + (error.message || 'Unknown')], payees: [] };
  }
  
  return { tags: ['Lỗi: Không có phản hồi'], payees: [] };
}
