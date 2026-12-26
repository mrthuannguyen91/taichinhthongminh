export function analyzeTransactionNLP(note: string, category: string, type: string) {
  const lowerNote = (note || '').toLowerCase();
  const newTags = new Set<string>();
  const newPayees = new Set<string>();

  const tagDict: Record<string, string[]> = {
    'shopee': ['shopee', 'sp', 'xọp pi', 'shopeepay'],
    'lazada': ['lazada', 'laz'],
    'ăn uống': ['ăn', 'nhậu', 'cf', 'cafe', 'cà phê', 'trà sữa', 'bữa sáng', 'bữa trưa', 'bữa tối', 'nhà hàng', 'food', 'grabfood', 'shopeefood', 'thịt', 'cá', 'rau', 'bia', 'rượu', 'phở', 'bún'],
    'con cái': ['bỉm', 'sữa', 'đồ chơi', 'tiêm phòng', 'khám', 'học phí', 'học', 'bệnh', 'quần áo trẻ', 'con'],
    'ô tô': ['xăng', 'rửa xe', 'phạt nguội', 'đỗ xe', 'gửi xe', 'bảo dưỡng', 'nhớt', 'sửa xe', 'cầu đường', 'bot', 'phí đường', 'ô tô', 'xe hơi'],
    'xe máy': ['xe máy', 'thay nhớt', 'vá xe', 'bơm xe', 'gửi xe máy'],
    'nhà cửa': ['điện', 'nước', 'internet', 'wifi', 'rác', 'bảo vệ', 'tiền nhà', 'thuê nhà', 'sửa nhà', 'nội thất', 'gas', 'truyền hình'],
    'mua sắm': ['quần áo', 'giày', 'dép', 'mỹ phẩm', 'skincare', 'nước hoa', 'túi', 'phụ kiện', 'đồng hồ', 'trang sức', 'điện thoại', 'máy tính', 'ipad'],
    'sức khỏe': ['thuốc', 'khám bệnh', 'viện phí', 'bảo hiểm', 'nha khoa', 'tập gym', 'yoga', 'nhà thuốc', 'pharmacy'],
    'di chuyển': ['grab', 'be', 'gojek', 'taxi', 'máy bay', 'vé tàu', 'vé xe', 'bus', 'xe khách'],
    'giải trí': ['xem phim', 'netflix', 'spotify', 'du lịch', 'khách sạn', 'tour', 'game', 'k+,', 'hát', 'karaoke'],
    'quà cáp': ['quà', 'biếu', 'mừng thọ', 'cưới', 'ma chay', 'thăm đẻ', 'phúng điếu', 'sinh nhật'],
    'đầu tư': ['chứng khoán', 'cổ phiếu', 'coin', 'vàng', 'bất động sản', 'tiết kiệm', 'chứng chỉ quỹ', 'trái phiếu'],
    'chuyển khoản': ['chuyển tiền', 'ck', 'chuyển khoản', 'bank', 'atm', 'rút tiền', 'nạp tiền'],
    'tiện ích': ['thẻ điện thoại', 'nạp thẻ', 'viettel', 'mobi', 'vina']
  };

  const payeeDict: Record<string, string[]> = {
    'Vợ': ['vợ', 'vk', 'bà xã', 'bà nhà', 'vợ yêu'],
    'Chồng': ['chồng', 'ck', 'ông xã', 'chồng yêu'],
    'Mẹ': ['mẹ', 'mẫu thân', 'má'],
    'Bố': ['bố', 'ba', 'tía', 'phụ thân'],
    'Con': ['con', 'trai', 'gái', 'boy', 'girl'],
    'Công ty': ['công ty', 'lương', 'cty', 'boss', 'sếp'],
    'Shopee': ['shopee', 'spaylater'],
    'Tiki': ['tiki'],
    'Lazada': ['lazada']
  };

  if (lowerNote) {
    // 1. Dictionary Matching
    for (const [tag, keywords] of Object.entries(tagDict)) {
      if (keywords.some(kw => lowerNote.includes(kw))) newTags.add(tag);
    }
    for (const [payee, keywords] of Object.entries(payeeDict)) {
      if (keywords.some(kw => lowerNote.includes(kw))) newPayees.add(payee);
    }

    // 2. Action Verb Extraction (Mua, Đóng, Trả, Tiền)
    const actionMatches = lowerNote.match(/(?:mua|đóng|trả|tiền|phí) ([a-zđăâêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ\s]+)/gi);
    if (actionMatches) {
      actionMatches.forEach(match => {
        const words = match.split(' ').slice(1).join(' ').trim();
        if (words && words.length > 2 && words.length < 15) {
          const formatted = words.charAt(0).toUpperCase() + words.slice(1);
          newTags.add(formatted);
        }
      });
    }

    // 3. Preposition matching for Payees (cho, tới, từ)
    const payeeMatch = lowerNote.match(/(?:cho|tới|đến|từ|chuyển) ([a-zđăâêôơưáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵ]+)/i);
    if (payeeMatch && payeeMatch[1]) {
      const p = payeeMatch[1].trim();
      if (p && p.length > 1 && !['tiền', 'khoản', 'nhau', 'những', 'các'].includes(p)) {
        const formatted = p.charAt(0).toUpperCase() + p.slice(1);
        newPayees.add(formatted);
      }
    }

    // 4. Manual tags/payees
    const manualTags = note.match(/#[a-zA-Z0-9_À-ỹ]+/g)?.map((t: string) => t.substring(1)) || [];
    manualTags.forEach((t: string) => newTags.add(t));
    const manualPayees = note.match(/@[a-zA-Z0-9_À-ỹ]+/g)?.map((p: string) => p.substring(1)) || [];
    manualPayees.forEach((p: string) => newPayees.add(p));
  }

  // 5. Ultimate Fallback: Ensure EVERY transaction has at least one Tag!
  if (newTags.size === 0) {
    if (category && category !== 'Điều chỉnh nhanh') {
      const catTag = category.split('/')[0].trim();
      newTags.add(catTag);
    } else {
      newTags.add(type === 'Thu' ? 'Khoản Thu' : 'Khoản Chi');
    }
  }

  return { tags: Array.from(newTags), payees: Array.from(newPayees) };
}
