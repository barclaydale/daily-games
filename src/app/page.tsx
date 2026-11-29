import PlayGrid from "@/components/PlayGrid";
import { listResults } from "@/lib/results";

export const dynamic = "force-dynamic";

export default async function Play() {
  // Two days back covers every visitor time zone's "today".
  const since = new Date(new Date().getTime() - 2 * 864e5).toISOString().slice(0, 10);
  return <PlayGrid rows={await listResults(since)} />;
}
