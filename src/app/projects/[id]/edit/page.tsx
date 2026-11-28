'use client';

import { useParams } from 'next/navigation';
import { usePlan } from '@/store/plan';
import ProjectForm from '@/components/ProjectForm';
import { PageSkeleton, EmptyState } from '@/components/PageParts';
import { FileQuestion } from 'lucide-react';

export default function EditProjectPage() {
  const hydrated = usePlan((s) => s.hydrated);
  const projects = usePlan((s) => s.projects);
  const params = useParams<{ id: string }>();
  const project = projects.find((p) => p.id === params?.id);

  if (!hydrated) return <PageSkeleton />;

  if (!project) {
    return (
      <EmptyState
        icon={FileQuestion}
        title="ไม่พบโครงการที่ต้องการแก้ไข"
        description="อาจถูกลบไปแล้ว หรือลิงก์ไม่ถูกต้อง"
      />
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">แก้ไขโครงการ</h1>
        <p className="text-sm text-muted-foreground truncate">{project.name}</p>
      </div>
      <ProjectForm project={project} />
    </div>
  );
}
