import RecordsList from "@/components/RecordsList";
import { listResults } from "@/lib/results";

export const dynamic = "force-dynamic";

export default async function Records() {
  return <RecordsList rows={await listResults()} />;
}
