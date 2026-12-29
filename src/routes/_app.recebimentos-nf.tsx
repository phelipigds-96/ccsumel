import { createFileRoute } from "@tanstack/react-router";
import { RecebimentosPage } from "@/components/logistica/recebimentos-page";

export const Route = createFileRoute("/_app/recebimentos-nf")({
  component: () => <RecebimentosPage />,
});
