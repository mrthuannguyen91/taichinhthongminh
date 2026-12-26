'use client';

import { useState, useTransition, useEffect } from 'react';
import { getAccounts, syncAccounts, deleteAccount, Account } from '@/app/actions';
import { Save, Plus, AlertCircle, Trash2 } from 'lucide-react';

const TYPE_MAPPING: Record<string, string> = {
  'Khả dụng': 'Tài sản Thanh khoản (Khả dụng)',
  'Tích lũy': 'Tài sản Đầu tư (Tích lũy)',
  'Dự thu': 'Khoản Phải Thu (Dự thu)',
  'Dự kiến chi': 'Nợ ngắn hạn (Dự kiến chi)',
  'Ghi chú': 'Ghi chú'
};
const APP_TYPES = Object.keys(TYPE_MAPPING);

function FormulaInput({ value, formula, onChange, onFormulaChange }: { value: number, formula?: string, onChange: (val: number) => void, onFormulaChange: (f: string) => void }) {
  const [localVal, setLocalVal] = useState(value === 0 ? '' : new Intl.NumberFormat('en-US').format(value));
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (!isEditing) {
      setLocalVal(value === 0 ? '' : new Intl.NumberFormat('en-US').format(value));
    }
  }, [value, isEditing]);

  const handleBlur = () => {
    setIsEditing(false);
    let raw = localVal.trim();
    if (raw.startsWith('=')) {
      try {
        const expr = raw.substring(1).replace(/[^0-9\+\-\*\/\.\(\)]/g, '');
        if (expr) {
          const evaluated = new Function(`return ${expr}`)();
          if (!isNaN(evaluated)) {
            onChange(Math.round(evaluated));
            onFormulaChange(raw);
            return;
          }
        }
      } catch (e) {
        console.error("Lỗi công thức", e);
      }
    }
    // Default parse
    const num = parseInt(raw.replace(/[^0-9\-]/g, '') || '0', 10);
    onChange(num);
    onFormulaChange('');
  };

  return (
    <input
      type="text"
      className="cell-input"
      value={localVal}
      placeholder="0 hoặc =500+200"
      onFocus={() => {
        setIsEditing(true);
        if (formula && formula.startsWith('=')) {
          setLocalVal(formula);
        } else if (!localVal.startsWith('=')) {
          setLocalVal(localVal.replace(/,/g, ''));
        }
      }}
      onBlur={handleBlur}
      onKeyDown={(e) => {
        if (e.key === 'Enter') handleBlur();
      }}
      onChange={(e) => setLocalVal(e.target.value)}
      style={{ fontWeight: 600, color: 'var(--accent-gold)' }}
      title="Bắt đầu bằng dấu = để nhập công thức tính toán"
    />
  );
}

export default function ExcelEditor() {
  const [data, setData] = useState<Partial<Account>[]>([]);
  const [isPending, startTransition] = useTransition();
  const [isFetching, setIsFetching] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    getAccounts().then(accounts => {
      // Sort by type then name
      const sorted = accounts.sort((a, b) => {
        if (a.type < b.type) return -1;
        if (a.type > b.type) return 1;
        return a.name.localeCompare(b.name);
      });
      setData(sorted);
      setIsFetching(false);
    });
  }, []);

  const handleChange = (index: number, field: keyof Account, value: string | number) => {
    setData(prev => {
      const newData = [...prev];
      newData[index] = { ...newData[index], [field]: value };
      return newData;
    });
  };

  const handleDelete = async (index: number, id?: string) => {
    if (confirm('Anh có chắc chắn muốn xóa khoản mục này không? Hành động này không thể hoàn tác.')) {
      if (id) {
        setIsSaving(true);
        await deleteAccount(id);
        setIsSaving(false);
      }
      const newData = [...data];
      newData.splice(index, 1);
      setData(newData);
    }
  };

  const handleAddRow = () => {
    setData([...data, { id: '', name: '', type: 'Khả dụng', balance: 0, group: 'Khác', formula: '', note: '' }]);
  };

  const handleSave = () => {
    setMessage('');
    startTransition(async () => {
      try {
        const res = await syncAccounts(data);
        if (res.success) {
          setMessage(`✅ Đã đồng bộ thành công! (Cập nhật: ${res.updatedCount}, Thêm mới: ${res.addedCount})`);
          const latest = await getAccounts();
          setData(latest);
        }
      } catch (error) {
        setMessage(`❌ Lỗi khi đồng bộ: ${error}`);
      }
    });
  };

  if (isFetching) return <div style={{ textAlign: 'center', padding: '40px' }}>Đang tải dữ liệu Excel...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', paddingBottom: '60px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '5px' }}>
            ✏️ Quản lý hàng loạt
          </h2>
          <p className="text-secondary">Chỉnh sửa tên, phân loại và số dư hàng loạt. Bấm phím Tab để nhảy ô.</p>
        </div>
        
        <button 
          className="btn btn-primary" 
          onClick={handleSave}
          disabled={isPending || isSaving}
          style={{ fontSize: '1rem', padding: '12px 24px' }}
        >
          {(isPending || isSaving) ? 'Đang lưu...' : <><Save size={18} /> Lưu Đồng Bộ Lên Hệ Thống</>}
        </button>
      </div>

      {message && (
        <div style={{ padding: '16px', borderRadius: '12px', background: message.includes('✅') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: message.includes('✅') ? 'var(--accent-green)' : 'var(--accent-red)', border: `1px solid ${message.includes('✅') ? 'var(--accent-green)' : 'var(--accent-red)'}` }}>
          {message}
        </div>
      )}

      <div className="data-table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: '50px' }}>STT</th>
              <th style={{ width: '25%' }}>Tên khoản mục</th>
              <th style={{ width: '15%' }}>Nhóm (Tab)</th>
              <th style={{ width: '20%' }}>Phân loại</th>
              <th style={{ width: '20%' }}>Số dư (VNĐ)</th>
              <th style={{ width: '20%' }}>Ghi chú</th>
              <th style={{ width: '50px', textAlign: 'center' }}>Xóa</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr key={index}>
                <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{index + 1}</td>
                <td>
                  <input 
                    type="text" 
                    className="cell-input"
                    value={row.name || ''}
                    placeholder="Nhập tên ví..."
                    onChange={(e) => handleChange(index, 'name', e.target.value)}
                  />
                </td>
                <td>
                  <input 
                    type="text" 
                    className="cell-input"
                    value={row.group || ''}
                    placeholder="Khác"
                    onChange={(e) => handleChange(index, 'group', e.target.value)}
                  />
                </td>
                <td>
                  <select 
                    className="cell-select"
                    value={row.type || 'Khả dụng'}
                    onChange={(e) => handleChange(index, 'type', e.target.value)}
                  >
                    {APP_TYPES.map(t => <option key={t} value={t}>{TYPE_MAPPING[t]}</option>)}
                  </select>
                </td>
                <td>
                  <FormulaInput 
                    value={row.balance || 0} 
                    formula={row.formula}
                    onChange={(val) => handleChange(index, 'balance', val)} 
                    onFormulaChange={(f) => handleChange(index, 'formula', f)}
                  />
                </td>
                <td>
                  <input 
                    type="text" 
                    className="cell-input"
                    value={row.note || ''}
                    placeholder="Ghi chú..."
                    onChange={(e) => handleChange(index, 'note', e.target.value)}
                  />
                </td>
                <td style={{ textAlign: 'center' }}>
                  <button 
                    onClick={() => handleDelete(index, row.id)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-red)', cursor: 'pointer', padding: '5px' }}
                    title="Xóa dòng này"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        <div style={{ padding: '15px' }}>
          <button 
            className="btn btn-ghost"
            onClick={handleAddRow}
            style={{ width: '100%', borderStyle: 'dashed' }}
          >
            <Plus size={18} /> Thêm Dòng Mới
          </button>
        </div>
      </div>
      
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <AlertCircle size={16} /> 
        <em>Dữ liệu chỉ được lưu khi bạn bấm nút "Lưu Đồng Bộ Lên Hệ Thống" ở góc trên bên phải. Nếu dòng nào bỏ trống Tên, hệ thống sẽ tự động bỏ qua.</em>
      </div>
    </div>
  );
}
