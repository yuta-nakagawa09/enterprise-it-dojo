import { HomeDashboard } from "@/components/HomeDashboard";
import { getQuestionBank } from "@/lib/content-loader";

export default function HomePage() {
  const bank = getQuestionBank();
  return <HomeDashboard bank={bank} />;
}
