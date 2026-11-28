import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import { sarabun } from './fonts';
import AppProvider from '@/components/AppProvider';
import MainNav from '@/components/MainNav';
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
      <body className={`${sarabun.variable} font-sans min-h-screen flex flex-col`}>
        <AppProvider>
          <MainNav />
          <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-4 sm:px-6 sm:py-6">{children}</main>
          <AppFooter />
          <Toaster richColors position="top-center" closeButton />
        </AppProvider>
      </body>
    </html>
  );
}
