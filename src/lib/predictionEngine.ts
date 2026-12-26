export interface ExpectedIncome {
  category: string;
  expectedAmount: number;
  receivedAmount: number;
  isFullyReceived: boolean;
  frequency: 'Hàng tháng' | 'Hàng năm';
  confidence: 'Cao' | 'Vừa';
  sourceInfo: string;
}

export function generateIncomePredictions(transactions: any[]): ExpectedIncome[] {
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  // 1. Noise Reduction NLP
  const noiseKeywords = ['bán', 'thanh lý', 'lì xì', 'trúng', 'cho', 'tặng', 'bồi thường', 'bảo hiểm', 'hoàn trả', 'hoàn tiền', 'mượn', 'vay'];
  
  const incomes = transactions.filter(t => {
    if (t.type !== 'Thu') return false;
    if (['Điều chỉnh nhanh', 'Hoàn trả', 'Thu hồi nợ'].includes(t.category)) return false;
    
    const textContext = `${t.category} ${t.note || ''} ${t.tags?.join(' ') || ''}`.toLowerCase();
    
    // Allow 'Lương' even if it contains some noise words (like "bảo hiểm" in "trừ bảo hiểm")
    if (textContext.includes('lương')) return true;

    // Filter out one-time events
    if (noiseKeywords.some(kw => textContext.includes(kw))) {
      return false;
    }
    return true;
  });

  // Group incomes by category
  const categoryGroups = new Map<string, any[]>();
  incomes.forEach(t => {
    const arr = categoryGroups.get(t.category) || [];
    arr.push(t);
    categoryGroups.set(t.category, arr);
  });

  const predictions: ExpectedIncome[] = [];

  for (const [category, txs] of categoryGroups.entries()) {
    // Sort txs by date descending
    txs.sort((a, b) => {
      const dateA = a.date?.toDate ? a.date.toDate() : new Date(a.date);
      const dateB = b.date?.toDate ? b.date.toDate() : new Date(b.date);
      return dateB.getTime() - dateA.getTime();
    });

    let isMonthly = false;
    let isYearly = false;
    let expectedAmount = 0;
    let sourceInfo = '';
    let confidence: 'Cao' | 'Vừa' = 'Vừa';

    // Check last 6 months frequency for Monthly prediction
    let countLast6Months = 0;
    const recentAmounts = [];

    const sixMonthsAgo = new Date(today);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    for (const tx of txs) {
      const txDate = tx.date?.toDate ? tx.date.toDate() : new Date(tx.date);
      
      // Ignore current month for frequency generation
      if (txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear) {
        continue;
      }

      if (txDate > sixMonthsAgo) {
        countLast6Months++;
        if (recentAmounts.length < 3) {
          recentAmounts.push(tx.amount);
        }
      }
    }

    if (countLast6Months >= 2) {
      isMonthly = true;
      confidence = countLast6Months >= 4 ? 'Cao' : 'Vừa';
      // Average of last 3 occurrences
      expectedAmount = recentAmounts.reduce((a, b) => a + b, 0) / recentAmounts.length;
      sourceInfo = `Tần suất: Đều đặn hàng tháng`;
    }

    // 3. Check for Yearly prediction (ONLY for seasonal categories)
    const seasonalKeywords = ['thưởng', 'lễ', 'tết', 'cổ tức', 'lãi', 'quyết toán', 'quốc khánh', '2/9', 'sinh nhật', 'kỉ niệm', 'bổ sung', 'sxkd', 'kpi', 'tháng 13', 'quý'];
    const isSeasonalCategory = seasonalKeywords.some(kw => category.toLowerCase().includes(kw) || txs.some(t => (t.note||'').toLowerCase().includes(kw)));
    
    let monthShift = 0;

    if (!isMonthly && isSeasonalCategory) {
      const txLastYear = txs.find(tx => {
        const txDate = tx.date?.toDate ? tx.date.toDate() : new Date(tx.date);
        if (txDate.getFullYear() !== (currentYear - 1)) return false;
        
        const m = txDate.getMonth();
        // Exact same month
        if (m === currentMonth) {
          monthShift = 0;
          return true;
        }
        // Allow 1 month shift for bonuses (e.g. Sept 2nd bonus paid in August or Sept)
        if (m === currentMonth + 1 || m === currentMonth - 1) {
          monthShift = m - currentMonth;
          return true;
        }
        return false;
      });

      if (txLastYear) {
        isYearly = true;
        expectedAmount = txLastYear.amount;
        
        if (monthShift === 0) {
          sourceInfo = `Tần suất: Định kỳ hàng năm (Cùng kỳ năm ngoái)`;
        } else if (monthShift > 0) {
          sourceInfo = `Tần suất: Định kỳ hàng năm (Năm ngoái nhận vào tháng sau)`;
        } else {
          sourceInfo = `Tần suất: Định kỳ hàng năm (Năm ngoái nhận vào tháng trước)`;
        }
        
        confidence = 'Vừa';
      }
    }

    if (isMonthly || isYearly) {
      // Calculate received this month
      const currentMonthTxs = txs.filter(tx => {
        const txDate = tx.date?.toDate ? tx.date.toDate() : new Date(tx.date);
        return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
      });

      const receivedAmount = currentMonthTxs.reduce((sum, tx) => sum + tx.amount, 0);
      
      // Fuzzy Fulfillment: Tolerance 80% (if received is at least 80% of expected, consider it fully received)
      const isFullyReceived = receivedAmount >= (expectedAmount * 0.8);

      // If user received more than expected, adjust expected to match reality so the Radar doesn't look weird
      const finalExpectedAmount = receivedAmount > expectedAmount ? receivedAmount : expectedAmount;

      predictions.push({
        category,
        expectedAmount: finalExpectedAmount,
        receivedAmount,
        isFullyReceived,
        frequency: isMonthly ? 'Hàng tháng' : 'Hàng năm',
        confidence,
        sourceInfo
      });
    }
  }

  // Sort by highest expected amount
  return predictions.sort((a, b) => b.expectedAmount - a.expectedAmount);
}
