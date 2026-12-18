import ManabiWorkspace from "@/components/ManabiWorkspace";
import { getAllLmsState } from "@/lib/db";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialState = getAllLmsState();

  return <ManabiWorkspace initialState={initialState} />;
}
