import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/shared/Navbar';
import { ThemeProvider } from '@/components/shared/ThemeProvider';

const inter = Inter({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FinShield AI — Lá chắn Giao dịch & Không gian Điều tra Gian lận Agentic',
  description:
    'Kiểm tra an toàn trước khi tiền rời ví (ảnh chat, bill chuyển khoản, VietQR, link) kết nối thời gian thực với Không gian Điều tra Agentic Fintech & Public Shield API.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="light"
      data-radius="rounded"
      data-density="comfortable"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)] antialiased selection:bg-[var(--fs-brand-soft)] selection:text-[var(--fs-brand-ink)]">
        <ThemeProvider>
          <Navbar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
