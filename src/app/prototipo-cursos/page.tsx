import type { Metadata } from 'next';
import { CoursePrototype } from '@/features/course-prototype/CoursePrototype';

export const metadata: Metadata = {
  title: 'Prototipo de cursos',
  description: 'Muestra de lecciones y práctica Saber 11 con contenido local.',
  robots: { index: false, follow: false },
};

export default async function CoursePrototypePage({
  searchParams,
}: {
  searchParams: Promise<{ materia?: string | string[] }>;
}) {
  const { materia } = await searchParams;
  const initialSubject = typeof materia === 'string' ? materia : undefined;

  return <CoursePrototype key={initialSubject} initialSubject={initialSubject} />;
}
