import { useEffect } from "react";
import { useSeoMeta } from "@/hooks/useSeoMeta";
import { trackViewAreaAluno } from "@/lib/analytics/dataLayer";
import { StudentAreaBanner } from "@/components/sections/StudentArea/StudentAreaBanner";
import { StudentAreaMatricula } from "@/components/sections/StudentArea/StudentAreaMatricula";

export default function StudentAreaPage() {
  useSeoMeta({
    title: "Área do aluno | Pacer Academia",
    description:
      "Escolha a unidade Pacer em que você quer treinar e faça sua matrícula.",
    canonical: "/area-do-aluno",
    noIndex: true,
  });

  useEffect(() => {
    trackViewAreaAluno();
  }, []);

  return (
    <main>
      <StudentAreaBanner />
      <StudentAreaMatricula />
    </main>
  );
}
