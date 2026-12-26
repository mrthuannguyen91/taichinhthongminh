'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface Props {
  title: string;
  amount: string;
  color: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export default function ExpandableColumn({ title, amount, color, defaultOpen = true, children }: Props) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        style={{ 
          borderBottom: `3px solid ${color}`, 
          paddingBottom: '15px', 
          cursor: 'pointer',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          transition: 'all 0.2s',
          padding: '10px',
          borderRadius: '12px 12px 0 0',
          background: isOpen ? 'transparent' : 'rgba(255,255,255,0.3)',
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.5)'}
        onMouseLeave={(e) => e.currentTarget.style.background = isOpen ? 'transparent' : 'rgba(255,255,255,0.3)'}
        title="Nhấn để xem/ẩn chi tiết"
      >
        <div>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{title}</div>
          <div className="column-amount" style={{ color: color }}>{amount}</div>
        </div>
        <div style={{ padding: '8px', background: 'rgba(255,255,255,0.5)', borderRadius: '50%' }}>
          {isOpen ? <ChevronUp size={24} color={color}/> : <ChevronDown size={24} color={color}/>}
        </div>
      </div>

      {isOpen && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }} className="animate-fade-in">
          {children}
        </div>
      )}
    </div>
  );
}
