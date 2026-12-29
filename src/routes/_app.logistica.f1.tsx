import { createFileRoute } from "@tanstack/react-router";
import { RecebimentosPage } from "@/components/logistica/recebimentos-page";

export const Route = createFileRoute("/_app/logistica/f1")({
  component: () => <RecebimentosPage unidade="F1" />,
});
