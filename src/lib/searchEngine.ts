export interface ParsedSearchQuery {
  amount?: { operator: string; value: number } | null;
  month?: number;
  year?: number;
  dateString?: string;
  type?: string;
  keywords: string[];
}

function parseAmount(text: string): { operator: string; value: number } | null {
  const match = text.match(/(?:>|<|>=|<=|=|trên|dưới|hơn|khoảng)\s*([\d\.\,]+)\s*(k|tr|triệu|ngàn|nghìn)?/i);
  if (!match) return null;
  
  let operator = match[0].match(/>|<|>=|<=|=/)?.[0] || '';
  if (!operator) {
    if (text.includes('trên') || text.includes('hơn')) operator = '>';
    else if (text.includes('dưới')) operator = '<';
    else if (text.includes('khoảng')) operator = '='; // Approximation
    else operator = '>=';
  }

  let value = parseFloat(match[1].replace(/,/g, ''));
  const unit = match[2]?.toLowerCase();
  if (unit === 'k' || unit === 'ngàn' || unit === 'nghìn') value *= 1000;
  if (unit === 'tr' || unit === 'triệu') value *= 1000000;

  return { operator, value };
}

function parseTime(text: string): { month?: number; year?: number, dateString?: string } {
  let month: number | undefined;
  let year: number | undefined;
  let dateString: string | undefined;

  const monthMatch = text.match(/tháng\s*(\d{1,2})/i);
  if (monthMatch) month = parseInt(monthMatch[1], 10);

  const yearMatch = text.match(/năm\s*(\d{4})/i);
  if (yearMatch) year = parseInt(yearMatch[1], 10);

  if (text.includes('hôm nay')) dateString = 'today';
  else if (text.includes('hôm qua')) dateString = 'yesterday';
  else if (text.includes('tuần này')) dateString = 'this_week';
  else if (text.includes('tuần trước')) dateString = 'last_week';

  return { month, year, dateString };
}

export function parseSearchQuery(query: string): ParsedSearchQuery {
  const lowerQuery = query.toLowerCase();
  
  const amount = parseAmount(lowerQuery);
  const time = parseTime(lowerQuery);
  
  let type: string | undefined;
  if (lowerQuery.includes('lương') || lowerQuery.includes('thu') || lowerQuery.includes('nhận')) type = 'Thu';
  else if (lowerQuery.includes('chi') || lowerQuery.includes('mua') || lowerQuery.includes('trả') || lowerQuery.includes('tiền điện') || lowerQuery.includes('tiền nước')) type = 'Chi';

  // Remove parsed entities to get clean keywords
  let cleanQuery = lowerQuery
    .replace(/(?:>|<|>=|<=|=|trên|dưới|hơn|khoảng)\s*([\d\.\,]+)\s*(k|tr|triệu|ngàn|nghìn)?/i, '')
    .replace(/tháng\s*(\d{1,2})/i, '')
    .replace(/năm\s*(\d{4})/i, '')
    .replace(/(hôm nay|hôm qua|tuần này|tuần trước)/i, '');

  const keywords = cleanQuery.split(/\s+/).map(k => k.trim()).filter(k => k.length > 1);

  return { amount, ...time, type, keywords };
}

export function applySearchFilter(transactions: any[], query: string) {
  if (!query || query.trim() === '') return transactions;

  const parsed = parseSearchQuery(query);

  return transactions.filter(tx => {
    // 1. Amount Filter
    if (parsed.amount) {
      if (parsed.amount.operator === '>' && tx.amount <= parsed.amount.value) return false;
      if (parsed.amount.operator === '<' && tx.amount >= parsed.amount.value) return false;
      if (parsed.amount.operator === '>=' && tx.amount < parsed.amount.value) return false;
      if (parsed.amount.operator === '<=' && tx.amount > parsed.amount.value) return false;
      // Approximation for '='
      if (parsed.amount.operator === '=' && Math.abs(tx.amount - parsed.amount.value) > (parsed.amount.value * 0.1)) return false; 
    }

    // 2. Time Filter
    const txDate = tx.date?.toDate ? tx.date.toDate() : new Date(tx.date);
    if (parsed.month && (txDate.getMonth() + 1) !== parsed.month) return false;
    if (parsed.year && txDate.getFullYear() !== parsed.year) return false;
    
    if (parsed.dateString) {
      const today = new Date();
      if (parsed.dateString === 'today') {
        if (txDate.toDateString() !== today.toDateString()) return false;
      }
      if (parsed.dateString === 'yesterday') {
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        if (txDate.toDateString() !== yesterday.toDateString()) return false;
      }
      // week logic can be added here if needed
    }

    // 3. Type Filter
    if (parsed.type && tx.type !== parsed.type && parsed.type === 'Thu') {
        // Soft match: if user types "lương" but it's a "Chuyển khoản" from company, allow it if note matches
        if (!(tx.type === 'Chuyển khoản' && tx.amount > 0)) return false; 
    }

    // 4. Keyword Match (Fuzzy)
    if (parsed.keywords.length > 0) {
      const searchSpace = [
        tx.note || '',
        tx.category || '',
        ...(tx.tags || []),
        ...(tx.payees || [])
      ].join(' ').toLowerCase();

      // Ensure AT LEAST ONE keyword matches strongly (or all keywords match loosely)
      const matches = parsed.keywords.some(kw => searchSpace.includes(kw));
      if (!matches) return false;
    }

    return true;
  });
}
