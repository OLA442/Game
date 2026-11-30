import { createFileRoute } from "@tanstack/react-router";
import { CompoundApp } from "@/components/compound/App";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <CompoundApp />;
}
