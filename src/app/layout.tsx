import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { sarabun } from './fonts';
import AppProvider from '@/components/AppProvider';
import AppShell from '@/components/AppShell';
import AppFooter from '@/components/AppFooter';
import './globals.css';

export const metadata: Metadata = {
  title: 'ระบบติดตามแผนปฏิบัติการประจำปี',
  description:
    'ระบบติดตามแผนปฏิบัติการประจำปีและโครงการ Gantt Chart, Dashboard งบประมาณ, รายงาน PDF/CSV/JSON',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="th" suppressHydrationWarning>
      <body className={`${sarabun.variable} font-sans min-h-screen`}>
        <AppProvider>
          <AppShell>
            {children}
            <AppFooter />
          </AppShell>
          <Toaster richColors position="top-center" closeButton />
        </AppProvider>
      </body>
    </html>
  );
}
