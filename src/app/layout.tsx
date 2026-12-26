import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import Link from "next/link";
import Script from "next/script";
import { LayoutDashboard, BookOpen, Car, Settings, ShieldAlert, Target, BrainCircuit, TrendingUp, HandCoins } from "lucide-react";
import FallingMoney from "@/components/FallingMoney";
import GlobalSearch from "@/components/GlobalSearch";

const outfit = Outfit({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: "Tài Chính Thông Minh",
  description: "Hệ sinh thái quản lý tài chính cá nhân",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TC Thông Minh",
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#184e86",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={outfit.variable}>
      <head>
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
      </head>
      <body className={outfit.className}>
        {/* Service Worker Registration */}
        <Script
          id="service-worker-registration"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    console.log('ServiceWorker registration successful');
                  }, function(err) {
                    console.log('ServiceWorker registration failed: ', err);
                  });
                });
              }
            `,
          }}
        />
        <nav className="glass-card mobile-nav" style={{ position: 'relative', zIndex: 10, margin: '20px auto', maxWidth: '1280px', display: 'flex', justifyContent: 'center', padding: '16px 32px', gap: '40px', borderRadius: '24px' }}>
          <div className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: 'var(--text-secondary)', fontWeight: 500, fontSize: '1.05rem', transition: 'color 0.2s' }}>
            <GlobalSearch />
            <span className="mobile-only-label">Tìm Kiếm</span>
          </div>
          <Link href="/" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-primary)', fontWeight: 600, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <LayoutDashboard size={20} />
            <span>Bảng Điều Khiển</span>
          </Link>
          <Link href="/ledger" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontWeight: 500, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <BookOpen size={20} />
            <span>Sổ Kế Toán</span>
          </Link>
          <Link href="/debt" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ff6347', fontWeight: 600, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <HandCoins size={20} />
            <span>Sổ Nợ</span>
          </Link>
          <Link href="/buffer" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontWeight: 500, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <Car size={20} />
            <span>Hồ Chứa Tích Lũy</span>
          </Link>
          <Link href="/budget" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontWeight: 500, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <ShieldAlert size={20} />
            <span>Kiểm Soát Chi Tiêu</span>
          </Link>
          <Link href="/goals" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-cyan)', fontWeight: 600, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <Target size={20} />
            <span>Quỹ Mục Tiêu</span>
          </Link>
          <Link href="/settings" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', fontWeight: 500, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <Settings size={20} />
            <span>Cài Đặt</span>
          </Link>
          <Link href="/forecast" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#8b5cf6', fontWeight: 600, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <TrendingUp size={20} />
            <span>Dự Báo</span>
          </Link>
          <Link href="/war-room" className="nav-item" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ffb703', fontWeight: 600, transition: 'color 0.2s', fontSize: '1.05rem' }}>
            <BrainCircuit size={20} />
            <span>Cố Vấn AI</span>
          </Link>
        </nav>
        
        <FallingMoney />

        <main className="container animate-fade-in-opacity" style={{ position: 'relative', zIndex: 1 }}>
          {children}
        </main>
      </body>
    </html>
  );
}
