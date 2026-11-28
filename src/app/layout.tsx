import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono, Tektur } from 'next/font/google';
import './globals.css';
import { AppShell } from '@/components/shared/AppShell';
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
      data-theme="light"
      data-radius="rounded"
      data-density="comfortable"
      className={`${tektur.variable} ${beVietnam.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Đặt nền sáng/tối trước khi vẽ theo chế độ: Người dùng sáng, Chuyên viên & Đối tác tối, /guardian luôn sáng. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var p=location.pathname,r=p.indexOf('/guardian')===0?'guardian':(p==='/ops'||p.indexOf('/ops/')===0)?'ops':(p==='/developers'||p.indexOf('/developers/')===0)?'developers':'consumer',t=r==='ops'||r==='developers'?'dark':'light';if(r!=='guardian'){var raw=sessionStorage.getItem('finshield.themeOverride.v1');if(raw){var o=JSON.parse(raw);if(o&&(o[r]==='light'||o[r]==='dark'))t=o[r]}}document.documentElement.dataset.theme=t;document.documentElement.dataset.surface=r;if(localStorage.getItem('finshield.easyRead.v1')==='true')document.documentElement.classList.add('fs-easy-read')}catch(e){}",
          }}
        />
      </head>
      <body className="min-h-dvh bg-[var(--fs-canvas)] text-[var(--fs-ink-strong)] antialiased">
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
