'use client';

import { usePlan } from '@/store/plan';
import ProjectForm from '@/components/ProjectForm';
import { PageSkeleton } from '@/components/PageParts';

export default function NewProjectPage() {
  const hydrated = usePlan((s) => s.hydrated);

  if (!hydrated) return <PageSkeleton />;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">เพิ่มโครงการใหม่</h1>
        <p className="text-sm text-muted-foreground">
          กรอกข้อมูลโครงการสำหรับปีงบประมาณที่เลือกไว้ ข้อมูลจะถูกบันทึกในเบราว์เซอร์ของคุณเท่านั้น
        </p>
      </div>
      <ProjectForm />
    </div>
  );
}
