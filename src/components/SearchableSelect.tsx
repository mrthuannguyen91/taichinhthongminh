'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ChevronDown, Search, AlertCircle } from 'lucide-react';

const removeAccents = (str: string) => {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
};

interface Option {
  id: string;
  name: string;
}

interface SearchableSelectProps {
  options: Option[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export default function SearchableSelect({ options, value, onChange, placeholder = "Chọn...", disabled = false }: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Sync internal search term with external value on load or value change
  useEffect(() => {
    const selectedOpt = options.find(o => o.id === value);
    if (selectedOpt && !isOpen) {
      setSearchTerm(selectedOpt.name);
    } else if (value && !isOpen) {
      setSearchTerm(value);
    } else if (!value && !isOpen) {
      setSearchTerm('');
    }
  }, [value, options, isOpen]);

  // Handle outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        // Reset search term to currently selected option on close
        const selectedOpt = options.find(o => o.id === value);
        if (selectedOpt) setSearchTerm(selectedOpt.name);
        else if (value) setSearchTerm(value);
        else setSearchTerm('');
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef, value, options]);

  const normalizedSearch = removeAccents(searchTerm).toLowerCase();
  
  const filteredOptions = options.filter(option => 
    removeAccents(option.name).toLowerCase().includes(normalizedSearch)
  );

  const exactMatch = options.some(option => option.name.trim().toLowerCase() === searchTerm.trim().toLowerCase());
  const normalizedExactMatch = options.find(option => removeAccents(option.name).trim().toLowerCase() === normalizedSearch.trim());
  
  const showAddOption = searchTerm.trim().length > 0 && !exactMatch;

  return (
    <div ref={wrapperRef} style={{ position: 'relative', width: '100%' }}>
      <div 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          position: 'relative' 
        }}
        onClick={() => {
            if(!disabled) {
                setIsOpen(true);
                setSearchTerm('');
            }
        }}
      >
        <input
          className="input-field"
          style={{ 
            width: '100%', 
            paddingRight: '35px', 
            cursor: disabled ? 'not-allowed' : 'text',
            backgroundColor: disabled ? '#f5f5f5' : 'var(--bg-secondary)',
          }}
          type="text"
          value={isOpen ? searchTerm : (options.find(o => o.id === value)?.name || value || '')}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => {
            setIsOpen(true);
            setSearchTerm(''); // Clear text to show all options initially
          }}
          placeholder={placeholder}
          disabled={disabled}
        />
        <ChevronDown 
          size={18} 
          style={{ 
            position: 'absolute', 
            right: '12px', 
            color: 'var(--text-secondary)',
            pointerEvents: 'none'
          }} 
        />
      </div>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: '4px',
          backgroundColor: '#ffffff',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
          maxHeight: '250px',
          overflowY: 'auto',
          zIndex: 9999
        }}>
          {showAddOption && (
            <div
              onClick={() => {
                // Nếu trùng hoàn toàn khi bỏ dấu, ưu tiên lấy bản gốc có dấu thay vì tạo mới
                if (normalizedExactMatch) {
                  onChange(normalizedExactMatch.id);
                  setSearchTerm(normalizedExactMatch.name);
                } else {
                  onChange(searchTerm.trim());
                }
                setIsOpen(false);
              }}
              style={{
                padding: '12px 16px',
                cursor: 'pointer',
                borderBottom: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--accent-blue)',
                fontWeight: 700,
                fontSize: '0.95rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px'
              }}
            >
              <div>+ Thêm mục mới: "{searchTerm.trim()}"</div>
              
              {normalizedExactMatch ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--accent-gold)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                  <AlertCircle size={12} /> Hạng mục này đã tồn tại ({normalizedExactMatch.name}). Hệ thống sẽ tự dùng bản gốc!
                </div>
              ) : filteredOptions.length > 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 500, fontStyle: 'italic' }}>
                  <AlertCircle size={12} /> Gợi ý: Kiểm tra xem có giống các hạng mục bên dưới không?
                </div>
              ) : null}
            </div>
          )}

          {filteredOptions.length > 0 ? (
            filteredOptions.map(option => (
              <div
                key={option.id}
                onClick={() => {
                  onChange(option.id);
                  setSearchTerm(option.name);
                  setIsOpen(false);
                }}
                style={{
                  padding: '12px 16px',
                  cursor: 'pointer',
                  borderBottom: '1px solid var(--border-color)',
                  backgroundColor: value === option.id ? 'var(--bg-secondary)' : 'transparent',
                  color: 'var(--text-primary)',
                  transition: 'background-color 0.2s',
                  fontSize: '0.95rem'
                }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = value === option.id ? 'var(--bg-secondary)' : 'transparent'}
              >
                {option.name}
              </div>
            ))
          ) : (
            !showAddOption && (
              <div style={{ padding: '12px 16px', color: 'var(--text-secondary)', textAlign: 'center', fontSize: '0.9rem' }}>
                Không tìm thấy kết quả
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}
