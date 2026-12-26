import { Settings, Construction } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function SettingsPage() {
  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', textAlign: 'center' }}>
      <div className="glass-card animate-fade-in" style={{ padding: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
        <div style={{ background: 'rgba(139, 92, 246, 0.1)', padding: '20px', borderRadius: '50%', color: '#8b5cf6' }}>
          <Construction size={48} />
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
          Khu Vực Đang Xây Dựng
        </h1>
        <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary)', maxWidth: '500px', lineHeight: 1.6 }}>
          Chức năng Cài Đặt hệ thống đang được AI hoàn thiện và sẽ sớm ra mắt trong bản cập nhật tiếp theo. Cảm ơn đại ca đã kiên nhẫn!
        </p>
      </div>
    </div>
  );
}
