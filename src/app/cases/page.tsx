import { CaseWorkbench } from "@/components/CaseWorkbench";
import { getSimulationCases } from "@/lib/content-loader";

export default function CasesPage() {
  const data = getSimulationCases();
  return <CaseWorkbench data={data} />;
}
