import FlagQuiz from "@/components/FlagQuiz";
import { cookieOk } from "@/lib/auth";
import { flagStats } from "@/lib/flag-stats";

export const dynamic = "force-dynamic";

export default async function Flags() {
  const [stats, connected] = await Promise.all([flagStats(), cookieOk()]);
  return <FlagQuiz initial={stats} connected={connected} />;
}
