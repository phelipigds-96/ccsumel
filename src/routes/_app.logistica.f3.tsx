import { createFileRoute } from "@tanstack/react-router";
import { RecebimentosPage } from "@/components/logistica/recebimentos-page";

export const Route = createFileRoute("/_app/logistica/f3")({
  component: () => <RecebimentosPage unidade="F3" />,
});
