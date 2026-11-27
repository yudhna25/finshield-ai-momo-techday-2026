import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono, Tektur } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/shared/Navbar';
import { ThemeProvider } from '@/components/shared/ThemeProvider';

/* Chữ (ADR-009): tiêu đề Tektur · thân bài Be Vietnam Pro · số đo JetBrains Mono — đều có bộ tiếng Việt. */
const tektur = Tektur({
  subsets: ['latin', 'vietnamese'],
  axes: ['wdth'],
  variable: '--font-tektur',
  display: 'swap',
});

const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'FinShield AI — Soi bằng chứng trước khi tiền rời ví',
  description:
    'Dán tin nhắn, thả ảnh bill hay mã VietQR: FinShield AI soi qua 4 tầng, làm nổi khối chỗ bị sửa, mời người thân đồng duyệt và nối thẳng vào vòng điều tra Ops có người duyệt.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      data-theme="dark"
      data-radius="rounded"
      data-density="comfortable"
      className={`${tektur.variable} ${beVietnam.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* /guardian luôn sáng: đặt theme trước khi vẽ để người thân không thấy nháy nền tối. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(location.pathname.indexOf('/guardian')===0){document.documentElement.dataset.theme='light'}}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-dvh bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)] antialiased">
        <ThemeProvider>
          <Navbar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
