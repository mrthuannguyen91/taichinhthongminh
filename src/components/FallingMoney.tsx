'use client';

import { useEffect, useState } from 'react';

const ITEMS = ['💰', '💵', '🪙', '💎'];

export default function FallingMoney() {
  const [elements, setElements] = useState<any[]>([]);

  useEffect(() => {
    // Chỉ render trên client để tránh lỗi Hydration mismatch của Next.js
    const isMobile = window.innerWidth < 768;
    const numItems = isMobile ? 15 : 30; // Ít hiệu ứng hơn trên điện thoại để tránh giật lag
    
    const newElements = Array.from({ length: numItems }).map((_, i) => {
      const type = ITEMS[Math.floor(Math.random() * ITEMS.length)];
      const left = Math.random() * 100; // Từ 0 đến 100vw
      const animationDuration = 5 + Math.random() * 15; // Rơi từ 5s đến 20s
      const animationDelay = Math.random() * 10; // Chờ từ 0s đến 10s trước khi rơi
      const fontSize = 1 + Math.random() * 1.5; // Kích thước ngẫu nhiên
      const blur = Math.random() * 2; // Độ mờ ngẫu nhiên (tạo độ sâu)
      const opacity = 0.1 + Math.random() * 0.15; // Trong suốt từ 0.1 đến 0.25 (rất mờ để không làm rối mắt)
      
      return { id: i, type, left, animationDuration, animationDelay, fontSize, blur, opacity };
    });
    
    setElements(newElements);
  }, []);

  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, left: 0, 
      width: '100vw', height: '100vh', 
      pointerEvents: 'none', 
      zIndex: 0, 
      overflow: 'hidden' 
    }}>
      {elements.map((el) => (
        <div
          key={el.id}
          className="falling-money"
          style={{
            position: 'absolute',
            top: '-10vh',
            left: `${el.left}vw`,
            animation: `fall ${el.animationDuration}s linear ${el.animationDelay}s infinite`,
            fontSize: `${el.fontSize}rem`,
            opacity: el.opacity,
            filter: `blur(${el.blur}px)`
          }}
        >
          {el.type}
        </div>
      ))}
    </div>
  );
}
