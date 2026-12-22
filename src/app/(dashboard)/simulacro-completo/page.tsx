import ProtectedPage from '@/components/ProtectedPage';
import { SimulacroCompletoSectionPage } from '@/features/exam/pages/SimulacroCompletoSectionPage';
import { fetchFullExamQuestionCount } from '@/features/exam/services/examQuestionsServer';

export default async function Page() {
  const totalQuestions = await fetchFullExamQuestionCount();
  return (
    <ProtectedPage blockDemoContent={false}>
      <SimulacroCompletoSectionPage totalQuestions={totalQuestions} />
    </ProtectedPage>
  );
}
