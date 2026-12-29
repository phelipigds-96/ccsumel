import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  CalendarOff,
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  Truck,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  createRecebimento,
  deleteRecebimento,
  formatDataBR,
  formatHora,
  getGoogleCalendarConfig,
  getTodayLocalIso,
  listRecebimentos,
  saveGoogleCalendarConfig,
  searchFornecedoresSimples,
  syncRecebimentoWithGoogle,
  UNIDADES_INFO,
  UNIDADES_ORDEM,
  updateRecebimento,
  type FornecedorSugestao,
  type RecebimentoNF,
  type StatusRecebimento,
  type UnidadeLogistica,
} from "@/lib/recebimentos-nf";

interface RecebimentosPageProps {
  unidade?: UnidadeLogistica;
}

interface FormState {
  unidade: UnidadeLogistica;
  status_recebimento: StatusRecebimento;
  numero_nf: string;
  fornecedor_id: string | null;
  fornecedor_nome: string;
  quantidade_volumes: string;
  conferente_nome: string;
  hora_inicio: string;
  hora_fim: string;
  data_recebimento: string;
  tem_ocorrencia: boolean;
  ocorrencia_descricao: string;
  observacao: string;
}

function emptyForm(defaultUnidade: UnidadeLogistica): FormState {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const endDate = new Date(now.getTime() + 30 * 60 * 1000);
  const eh = String(endDate.getHours()).padStart(2, "0");
  const em = String(endDate.getMinutes()).padStart(2, "0");
  return {
    unidade: defaultUnidade,
    status_recebimento: "recebido",
    numero_nf: "",
    fornecedor_id: null,
    fornecedor_nome: "",
    quantidade_volumes: "1",
    conferente_nome: "",
    hora_inicio: `${hh}:${mm}`,
    hora_fim: `${eh}:${em}`,
    data_recebimento: getTodayLocalIso(),
    tem_ocorrencia: false,
    ocorrencia_descricao: "",
    observacao: "",
  };
}

function SyncBadge({
  row,
  onRetry,
  retrying,
}: {
  row: RecebimentoNF;
  onRetry: (r: RecebimentoNF) => void;
  retrying: boolean;
}) {
  if (row.google_sync_status === "sincronizado") {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 text-[10px] whitespace-nowrap"
      >
        <CalendarCheck2 className="mr-1 h-3 w-3" /> Agenda OK
      </Badge>
    );
  }
  if (row.google_sync_status === "erro") {
    return (
      <div className="inline-flex items-center gap-1">
        <Badge
          variant="outline"
          className="border-destructive/30 bg-destructive/10 text-destructive text-[10px] whitespace-nowrap"
          title={row.google_sync_error ?? "Erro ao sincronizar"}
        >
          <AlertTriangle className="mr-1 h-3 w-3" /> Erro
        </Badge>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          title="Reenviar para o Google Agenda"
          disabled={retrying}
          onClick={() => onRetry(row)}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${retrying ? "animate-spin" : ""}`} />
        </Button>
      </div>
    );
  }
  if (row.google_sync_status === "desativado") {
    return (
      <Badge variant="outline" className="text-muted-foreground text-[10px] whitespace-nowrap">
        <CalendarOff className="mr-1 h-3 w-3" /> Sem agenda
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-amber-500/30 bg-amber-500/10 text-amber-700 text-[10px] whitespace-nowrap"
    >
      <Clock className="mr-1 h-3 w-3" /> Pendente
    </Badge>
  );
}

export function RecebimentosPage({ unidade }: RecebimentosPageProps) {
  const { user } = useAuth();
  const readOnly = !!user?.readOnly;
  const isAdmin = !!user?.isAdmin;

  const allowedUnidades = useMemo<UnidadeLogistica[]>(() => {
    if (unidade) return [unidade];
    if (!user) return [];
    const perms = user.permissions ?? [];
    if (user.isAdmin || perms.includes("/recebimentos-nf")) return UNIDADES_ORDEM;
    return UNIDADES_ORDEM.filter((u) => perms.includes(UNIDADES_INFO[u].perm));
  }, [unidade, user]);

  const info = unidade
    ? UNIDADES_INFO[unidade]
    : {
        codigo: allowedUnidades[0] ?? "CD",
        label: "todas as filiais",
        titulo: "Recebimentos NF",
        descricao:
          "Registre entradas de mercadorias (Depósito, Esteio, Sapucaia e São Leopoldo) com envio automático ao Google Agenda.",
        perm: "/recebimentos-nf",
      };

  const [rows, setRows] = useState<RecebimentoNF[]>([]);
  const [loading, setLoading] = useState(true);
  const [tabelaAusente, setTabelaAusente] = useState(false);

  // Filtros
  const [busca, setBusca] = useState("");
  const [filtroData, setFiltroData] = useState("");
  const [filtroUnidade, setFiltroUnidade] = useState<UnidadeLogistica | "todas">(
    unidade ?? "todas",
  );
  const [filtroOcorrencia, setFiltroOcorrencia] = useState<"todos" | "com" | "sem">("todos");

  // Modal de criação/edição
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<RecebimentoNF | null>(null);
  const [form, setForm] = useState<FormState>(() => emptyForm(unidade ?? "CD"));
  const [saving, setSaving] = useState(false);

  // Autocomplete de fornecedores
  const [sugestoes, setSugestoes] = useState<FornecedorSugestao[]>([]);
  const [sugestoesAbertas, setSugestoesAbertas] = useState(false);
  const [buscandoForn, setBuscandoForn] = useState(false);
  const fornBoxRef = useRef<HTMLDivElement>(null);

  // Exclusão e reenvio
  const [deleting, setDeleting] = useState<RecebimentoNF | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  // Configuração Google Agenda
  const [configOpen, setConfigOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [agendaConfigurada, setAgendaConfigurada] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setTabelaAusente(false);
    try {
      const [data, cfg] = await Promise.all([
        listRecebimentos(unidade ?? allowedUnidades),
        getGoogleCalendarConfig().catch(() => ({ url: "", secret: "" })),
      ]);
      setRows(data);
      setWebhookUrl(cfg.url);
      setWebhookSecret(cfg.secret);
      setAgendaConfigurada(Boolean(cfg.url));
    } catch (err: any) {
      const msg = String(err?.message ?? "");
      if (msg.includes("recebimentos_nf") || err?.code === "42P01") {
        setTabelaAusente(true);
      } else {
        toast.error(`Erro ao carregar recebimentos: ${msg}`);
      }
    } finally {
      setLoading(false);
    }
  }, [unidade, allowedUnidades]);

  useEffect(() => {
    void load();
  }, [load]);

  // Busca fornecedores conforme digita
  useEffect(() => {
    if (!dialogOpen || !sugestoesAbertas) return;
    const t = setTimeout(() => {
      setBuscandoForn(true);
      searchFornecedoresSimples(form.fornecedor_nome)
        .then(setSugestoes)
        .finally(() => setBuscandoForn(false));
    }, 200);
    return () => clearTimeout(t);
  }, [form.fornecedor_nome, dialogOpen, sugestoesAbertas]);

  // Fecha dropdown de fornecedores ao clicar fora
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (fornBoxRef.current && !fornBoxRef.current.contains(e.target as Node)) {
        setSugestoesAbertas(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const filtered = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return rows.filter((r) => {
      if (!unidade && filtroUnidade !== "todas" && r.unidade !== filtroUnidade) return false;
      if (filtroData && String(r.data_recebimento).slice(0, 10) !== filtroData) return false;
      if (filtroOcorrencia === "com" && !r.tem_ocorrencia) return false;
      if (filtroOcorrencia === "sem" && r.tem_ocorrencia) return false;
      if (q) {
        const hit = [
          r.numero_nf,
          r.fornecedor_nome,
          r.conferente_nome,
          UNIDADES_INFO[r.unidade]?.label,
          r.ocorrencia_descricao,
          r.observacao,
          r.created_by_name,
        ]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q));
        if (!hit) return false;
      }
      return true;
    });
  }, [rows, unidade, filtroUnidade, busca, filtroData, filtroOcorrencia]);

  const hojeIso = getTodayLocalIso();
  const stats = useMemo(() => {
    const hojeCount = rows.filter((r) => String(r.data_recebimento).slice(0, 10) === hojeIso).length;
    const totalVolumes = filtered.reduce((acc, r) => acc + (Number(r.quantidade_volumes) || 0), 0);
    const ocorrencias = filtered.filter((r) => r.tem_ocorrencia).length;
    return { total: filtered.length, hojeCount, totalVolumes, ocorrencias };
  }, [rows, filtered, hojeIso]);

  const openNew = () => {
    setEditing(null);
    const defaultUnidade =
      unidade ?? (filtroUnidade !== "todas" ? filtroUnidade : allowedUnidades[0] ?? "CD");
    setForm(emptyForm(defaultUnidade));
    setSugestoes([]);
    setSugestoesAbertas(false);
    setDialogOpen(true);
  };

  const openEdit = (r: RecebimentoNF) => {
    setEditing(r);
    setForm({
      unidade: r.unidade,
      status_recebimento: r.status_recebimento ?? "recebido",
      numero_nf: r.numero_nf,
      fornecedor_id: r.fornecedor_id,
      fornecedor_nome: r.fornecedor_nome,
      quantidade_volumes: String(r.quantidade_volumes),
      conferente_nome: r.conferente_nome ?? "",
      hora_inicio: formatHora(r.hora_inicio) === "—" ? "" : formatHora(r.hora_inicio),
      hora_fim: formatHora(r.hora_fim) === "—" ? "" : formatHora(r.hora_fim),
      data_recebimento: String(r.data_recebimento).slice(0, 10),
      tem_ocorrencia: r.tem_ocorrencia,
      ocorrencia_descricao: r.ocorrencia_descricao ?? "",
      observacao: r.observacao ?? "",
    });
    setSugestoes([]);
    setSugestoesAbertas(false);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.numero_nf.trim()) {
      toast.error("Informe o número da Nota Fiscal.");
      return;
    }
    if (!form.fornecedor_nome.trim()) {
      toast.error("Informe o nome do fornecedor.");
      return;
    }
    if (!form.conferente_nome.trim()) {
      toast.error("Informe o nome do conferente.");
      return;
    }
    const volumes = Number(form.quantidade_volumes);
    if (!Number.isFinite(volumes) || volumes <= 0) {
      toast.error("Informe uma quantidade válida de volumes.");
      return;
    }
    if (!form.data_recebimento) {
      toast.error("Informe a data do recebimento.");
      return;
    }
    if (!form.hora_inicio || !form.hora_fim) {
      toast.error("Informe a hora de início e de fim do recebimento.");
      return;
    }
    if (form.hora_fim < form.hora_inicio) {
      toast.error("A hora de fim não pode ser anterior à hora de início.");
      return;
    }
    if (form.tem_ocorrencia && !form.ocorrencia_descricao.trim()) {
      toast.error("Descreva a ocorrência antes de salvar.");
      return;
    }

    setSaving(true);
    try {
      const input = {
        unidade: form.unidade,
        status_recebimento: form.status_recebimento,
        numero_nf: form.numero_nf,
        fornecedor_id: form.fornecedor_id,
        fornecedor_nome: form.fornecedor_nome,
        quantidade_volumes: volumes,
        conferente_nome: form.conferente_nome,
        data_recebimento: form.data_recebimento,
        hora_inicio: form.hora_inicio,
        hora_fim: form.hora_fim,
        tem_ocorrencia: form.tem_ocorrencia,
        ocorrencia_descricao: form.ocorrencia_descricao,
        observacao: form.observacao,
      };

      const saved = editing
        ? await updateRecebimento(editing.id, input)
        : await createRecebimento(input, user?.name || user?.username || "Usuário");

      setRows((prev) =>
        editing ? prev.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...prev],
      );
      setDialogOpen(false);

      if (saved.google_sync_status === "sincronizado") {
        toast.success(
          editing
            ? "Recebimento atualizado e sincronizado no Google Agenda!"
            : "Recebimento registrado e criado no Google Agenda!",
        );
      } else if (saved.google_sync_status === "erro") {
        toast.warning(
          `Salvo no portal, mas falhou ao enviar para o Google Agenda: ${saved.google_sync_error ?? "verifique a configuração."}`,
        );
      } else {
        toast.success(editing ? "Recebimento atualizado!" : "Recebimento registrado!");
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro ao salvar recebimento.");
    } finally {
      setSaving(false);
    }
  };

  const handleRetrySync = async (r: RecebimentoNF) => {
    setRetryingId(r.id);
    try {
      const updated = await syncRecebimentoWithGoogle(r, r.google_event_id ? "update" : "create");
      setRows((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      if (updated.google_sync_status === "sincronizado") {
        toast.success("Evento sincronizado no Google Agenda!");
      } else if (updated.google_sync_status === "desativado") {
        toast.info("Configure a URL do Google Apps Script primeiro.");
      } else {
        toast.error(updated.google_sync_error || "Falha ao sincronizar.");
      }
    } finally {
      setRetryingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      const result = await deleteRecebimento(deleting);
      setRows((prev) => prev.filter((x) => x.id !== deleting.id));
      if (deleting.google_event_id) {
        if (result.calendarDeleted) {
          toast.success("Recebimento excluído do portal e do Google Agenda!");
        } else {
          toast.warning(
            `Excluído do portal, mas não foi removido da agenda: ${result.calendarError ?? "verifique o script."}`,
          );
        }
      } else {
        toast.success("Recebimento excluído.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Erro ao excluir recebimento.");
    } finally {
      setDeleting(null);
    }
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await saveGoogleCalendarConfig({ url: webhookUrl, secret: webhookSecret });
      setAgendaConfigurada(Boolean(webhookUrl.trim()));
      setConfigOpen(false);
      toast.success("Configuração do Google Agenda salva!");
    } catch (err: any) {
      toast.error(err?.message || "Erro ao salvar configuração.");
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <div>
      <PageHeader
        title={info.titulo}
        description={info.descricao}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <Button
                variant="outline"
                size="sm"
                className="h-9 sm:h-8 text-xs"
                onClick={() => setConfigOpen(true)}
              >
                <Settings2 className="mr-1.5 h-3.5 w-3.5" />
                Google Agenda
                <span
                  className={`ml-1.5 h-2 w-2 rounded-full ${
                    agendaConfigurada ? "bg-emerald-500" : "bg-amber-400"
                  }`}
                />
              </Button>
            )}
            {!readOnly && (
              <Button
                size="sm"
                className="h-9 sm:h-8 bg-primary text-xs font-medium text-primary-foreground hover:bg-primary/90"
                onClick={openNew}
                disabled={tabelaAusente}
              >
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Novo Recebimento
              </Button>
            )}
          </div>
        }
      />

      {tabelaAusente && (
        <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900">
          <p className="font-semibold">Tabela `recebimentos_nf` ainda não criada no Supabase.</p>
          <p className="mt-1 text-xs">
            Execute a migration{" "}
            <code className="rounded bg-amber-500/20 px-1 py-0.5 font-mono">
              supabase/migrations/20261229120000_create_recebimentos_nf.sql
            </code>{" "}
            no SQL Editor do Supabase e clique em recarregar.
          </p>
        </div>
      )}

      {!agendaConfigurada && !loading && !tabelaAusente && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <span>
            <strong className="text-navy">Google Agenda ainda não conectado.</strong> Os lançamentos
            serão salvos normalmente no portal e podem ser enviados à agenda depois.
          </span>
          {isAdmin && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setConfigOpen(true)}
            >
              Configurar agora
            </Button>
          )}
        </div>
      )}

      {/* Resumo rápido */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Notas listadas
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-navy">{stats.total}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Recebidas hoje
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-primary">{stats.hojeCount}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Total de volumes
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-navy">
            {stats.totalVolumes}
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Com ocorrência
          </div>
          <div
            className={`mt-1 text-2xl font-bold tabular-nums ${
              stats.ocorrencias > 0 ? "text-destructive" : "text-emerald-600"
            }`}
          >
            {stats.ocorrencias}
          </div>
        </div>
      </div>

      {/* Filtro rápido por filial (quando na visão unificada) */}
      {!unidade && allowedUnidades.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFiltroUnidade("todas")}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              filtroUnidade === "todas"
                ? "border-navy bg-navy text-navy-foreground"
                : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            Todas as filiais
          </button>
          {allowedUnidades.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setFiltroUnidade(u)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                filtroUnidade === u
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {UNIDADES_INFO[u].label}
            </button>
          ))}
        </div>
      )}

      {/* Barra de filtros */}
      <div className="mb-4 flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por Nº NF, fornecedor ou ocorrência..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="h-9 pl-8 text-xs sm:text-sm"
          />
        </div>
        <Input
          type="date"
          value={filtroData}
          onChange={(e) => setFiltroData(e.target.value)}
          className="h-9 w-full sm:w-[160px]"
          title="Filtrar por data"
        />
        <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
          {(
            [
              { id: "todos", label: "Todas" },
              { id: "sem", label: "Sem ocorr." },
              { id: "com", label: "Com ocorr." },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFiltroOcorrencia(opt.id)}
              className={`flex-1 sm:flex-none rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filtroOcorrencia === opt.id
                  ? "bg-background text-navy shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Listagem */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" /> Carregando recebimentos...
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-accent text-primary">
              <Package className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-navy">Nenhum recebimento encontrado</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Registre a primeira entrada de Nota Fiscal de {info.label}.
            </p>
            {!readOnly && !tabelaAusente && (
              <Button size="sm" className="mt-4 h-9 text-xs" onClick={openNew}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Novo Recebimento
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Cards Mobile */}
            <div className="divide-y divide-border/60 md:hidden">
              {filtered.map((r) => (
                <div key={r.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant="outline" className="border-navy/25 bg-navy/5 text-navy text-[10px] font-semibold">
                          {UNIDADES_INFO[r.unidade]?.label ?? r.unidade}
                        </Badge>
                        <span className="font-mono text-sm font-bold text-navy">
                          NF {r.numero_nf}
                        </span>
                        {r.status_recebimento === "recusado" && (
                          <Badge
                            variant="outline"
                            className="border-destructive bg-destructive text-destructive-foreground text-[10px]"
                          >
                            Recusado
                          </Badge>
                        )}
                        {r.tem_ocorrencia ? (
                          <Badge
                            variant="outline"
                            className="border-destructive/30 bg-destructive/10 text-destructive text-[10px]"
                          >
                            <AlertTriangle className="mr-1 h-3 w-3" /> Com ocorrência
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 text-[10px]"
                          >
                            <CheckCircle2 className="mr-1 h-3 w-3" /> Sem ocorrência
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-sm font-medium text-foreground break-words">
                        <Truck className="mr-1 inline h-3.5 w-3.5 text-muted-foreground" />
                        {r.fornecedor_nome}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-lg bg-muted/60 px-2.5 py-1 text-center">
                      <div className="text-[10px] uppercase text-muted-foreground">Vol.</div>
                      <div className="text-sm font-bold tabular-nums text-navy">
                        {r.quantidade_volumes}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDataBR(r.data_recebimento)}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {formatHora(r.hora_inicio)} – {formatHora(r.hora_fim)}
                    </span>
                    {r.conferente_nome && (
                      <span className="font-medium text-foreground">
                        Conf.: {r.conferente_nome}
                      </span>
                    )}
                    <SyncBadge
                      row={r}
                      onRetry={handleRetrySync}
                      retrying={retryingId === r.id}
                    />
                  </div>

                  {r.tem_ocorrencia && r.ocorrencia_descricao && (
                    <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-2.5 text-xs text-destructive">
                      <strong>Ocorrência:</strong> {r.ocorrencia_descricao}
                    </div>
                  )}

                  {r.observacao && (
                    <p className="text-xs text-muted-foreground italic">{r.observacao}</p>
                  )}

                  {!readOnly && (
                    <div className="flex items-center justify-end gap-1 border-t border-border/40 pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 px-2.5 text-xs"
                        onClick={() => openEdit(r)}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-9 px-2.5 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleting(r)}
                      >
                        <Trash2 className="mr-1.5 h-3.5 w-3.5" /> Excluir
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Tabela Desktop */}
            <div className="hidden overflow-x-auto md:block">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Filial</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Horário</TableHead>
                    <TableHead>Nº NF</TableHead>
                    <TableHead>Fornecedor</TableHead>
                    <TableHead>Conferente</TableHead>
                    <TableHead className="text-right">Volumes</TableHead>
                    <TableHead>Ocorrência</TableHead>
                    <TableHead>Google Agenda</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap">
                        <Badge
                          variant="outline"
                          className="border-navy/25 bg-navy/5 text-navy text-[10px] font-semibold"
                        >
                          {UNIDADES_INFO[r.unidade]?.label ?? r.unidade}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs">
                        {formatDataBR(r.data_recebimento)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs tabular-nums">
                        {formatHora(r.hora_inicio)} – {formatHora(r.hora_fim)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-navy">
                        <div className="flex items-center gap-1.5">
                          <span>{r.numero_nf}</span>
                          {r.status_recebimento === "recusado" && (
                            <Badge
                              variant="outline"
                              className="border-destructive bg-destructive text-destructive-foreground text-[10px] py-0 px-1.5"
                            >
                              Recusado
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[260px]">
                        <div className="truncate font-medium text-foreground">
                          {r.fornecedor_nome}
                        </div>
                        {r.observacao && (
                          <div className="truncate text-[11px] text-muted-foreground">
                            {r.observacao}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                        {r.conferente_nome || "—"}
                      </TableCell>
                      <TableCell className="text-right font-semibold tabular-nums">
                        {r.quantidade_volumes}
                      </TableCell>
                      <TableCell className="max-w-[220px]">
                        {r.tem_ocorrencia ? (
                          <div>
                            <Badge
                              variant="outline"
                              className="border-destructive/30 bg-destructive/10 text-destructive text-[10px]"
                            >
                              Com ocorrência
                            </Badge>
                            {r.ocorrencia_descricao && (
                              <p
                                className="mt-1 truncate text-[11px] text-destructive/90"
                                title={r.ocorrencia_descricao}
                              >
                                {r.ocorrencia_descricao}
                              </p>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 text-[10px]"
                          >
                            Sem ocorrência
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <SyncBadge
                          row={r}
                          onRetry={handleRetrySync}
                          retrying={retryingId === r.id}
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {readOnly ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              title="Editar"
                              onClick={() => openEdit(r)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              title="Excluir"
                              onClick={() => setDeleting(r)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </div>

      {/* Modal de Novo / Editar Recebimento */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg p-4 sm:p-5 gap-3">
          <DialogHeader>
            <DialogTitle className="text-navy">
              {editing
                ? `Editar Recebimento — ${UNIDADES_INFO[form.unidade].label}`
                : "Novo Recebimento de NF"}
            </DialogTitle>
            <DialogDescription>
              Ao salvar, o evento é criado/atualizado na agenda Google com o prefixo{" "}
              <strong>[{UNIDADES_INFO[form.unidade].label}]</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-3">
            {/* Tipo de registro: Recebimento / Recusado (antes de tudo) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, status_recebimento: "recebido" }))}
                className={`flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors ${
                  form.status_recebimento === "recebido"
                    ? "border-emerald-600 bg-emerald-500/15 text-emerald-700"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <CheckCircle2 className="h-4 w-4" /> Recebimento
              </button>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, status_recebimento: "recusado" }))}
                className={`flex h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors ${
                  form.status_recebimento === "recusado"
                    ? "border-destructive bg-destructive/15 text-destructive"
                    : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                }`}
              >
                <AlertTriangle className="h-4 w-4" /> Recusado
              </button>
            </div>

            <div className="space-y-1.5">
              <Label>Filial *</Label>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {(allowedUnidades.length > 0 ? allowedUnidades : UNIDADES_ORDEM).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, unidade: u }))}
                    className={`flex h-9 items-center justify-center rounded-lg border px-2 text-xs font-semibold transition-colors ${
                      form.unidade === u
                        ? "border-navy bg-navy text-navy-foreground shadow-sm"
                        : "border-border bg-card text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {UNIDADES_INFO[u].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="numero_nf">1. Nº Nota Fiscal *</Label>
                <Input
                  id="numero_nf"
                  placeholder="Ex.: 123456"
                  value={form.numero_nf}
                  onChange={(e) => setForm((f) => ({ ...f, numero_nf: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quantidade_volumes">3. Quantidade de Volumes *</Label>
                <Input
                  id="quantidade_volumes"
                  type="number"
                  min={1}
                  step={1}
                  value={form.quantidade_volumes}
                  onChange={(e) => setForm((f) => ({ ...f, quantidade_volumes: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Autocomplete de Fornecedor com digitação livre */}
            <div className="relative space-y-1.5" ref={fornBoxRef}>
              <Label htmlFor="fornecedor_nome">2. Nome do Fornecedor *</Label>
              <Input
                id="fornecedor_nome"
                placeholder="Digite para buscar ou informe manualmente..."
                autoComplete="off"
                value={form.fornecedor_nome}
                onFocus={() => setSugestoesAbertas(true)}
                onChange={(e) => {
                  setForm((f) => ({
                    ...f,
                    fornecedor_nome: e.target.value,
                    fornecedor_id: null,
                  }));
                  setSugestoesAbertas(true);
                }}
                required
              />
              {sugestoesAbertas && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border border-border bg-popover p-1 shadow-lg">
                  {buscandoForn ? (
                    <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Buscando fornecedores...
                    </div>
                  ) : sugestoes.length === 0 ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      Nenhum fornecedor encontrado — você pode usar o nome digitado acima.
                    </div>
                  ) : (
                    sugestoes.map((s) => {
                      const label = s.razao_social || s.nome;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setForm((f) => ({
                              ...f,
                              fornecedor_id: s.id,
                              fornecedor_nome: label,
                            }));
                            setSugestoesAbertas(false);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs hover:bg-accent"
                        >
                          <span className="truncate font-medium text-foreground">{label}</span>
                          {s.codigo_interno && (
                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {s.codigo_interno}
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="conferente_nome">Nome do conferente *</Label>
              <Input
                id="conferente_nome"
                placeholder="Quem conferiu a mercadoria"
                value={form.conferente_nome}
                onChange={(e) => setForm((f) => ({ ...f, conferente_nome: e.target.value }))}
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="data_recebimento">6. Data *</Label>
                <Input
                  id="data_recebimento"
                  type="date"
                  value={form.data_recebimento}
                  onChange={(e) => setForm((f) => ({ ...f, data_recebimento: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hora_inicio">4. Início (hora) *</Label>
                <Input
                  id="hora_inicio"
                  type="time"
                  value={form.hora_inicio}
                  onChange={(e) => setForm((f) => ({ ...f, hora_inicio: e.target.value }))}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hora_fim">5. Fim (hora) *</Label>
                <Input
                  id="hora_fim"
                  type="time"
                  value={form.hora_fim}
                  onChange={(e) => setForm((f) => ({ ...f, hora_fim: e.target.value }))}
                  required
                />
              </div>
            </div>

            {/* Ocorrência */}
            <div className="space-y-2">
              <Label>7. Ocorrência *</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setForm((f) => ({ ...f, tem_ocorrencia: false, ocorrencia_descricao: "" }))
                  }
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    !form.tem_ocorrencia
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-700"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" /> Sem ocorrência
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, tem_ocorrencia: true }))}
                  className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                    form.tem_ocorrencia
                      ? "border-destructive bg-destructive/10 text-destructive"
                      : "border-border bg-card text-muted-foreground hover:bg-muted/50"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4" /> Com ocorrência
                </button>
              </div>
              {form.tem_ocorrencia && (
                <Textarea
                  placeholder="Descreva a ocorrência (ex.: avaria, falta de volume, divergência de preço/validade)..."
                  value={form.ocorrencia_descricao}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, ocorrencia_descricao: e.target.value }))
                  }
                  rows={3}
                  required
                />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="observacao">8. Observação</Label>
              <Textarea
                id="observacao"
                placeholder="Informações adicionais (opcional)..."
                value={form.observacao}
                onChange={(e) => setForm((f) => ({ ...f, observacao: e.target.value }))}
                rows={2}
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                disabled={saving}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                {editing ? "Salvar alterações" : "Registrar recebimento"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Configuração Google Agenda (Admin) */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-navy">Integração com Google Agenda</DialogTitle>
            <DialogDescription>
              Cole a URL do Web App publicado no Google Apps Script (terminada em{" "}
              <code className="font-mono text-xs">/exec</code>). O código pronto está em{" "}
              <code className="font-mono text-xs">docs/google-apps-script-recebimentos.js</code>.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveConfig} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="webhook_url">URL do Google Apps Script</Label>
              <Input
                id="webhook_url"
                placeholder="https://script.google.com/macros/s/.../exec"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="webhook_secret">Token/Senha opcional (SHARED_SECRET)</Label>
              <Input
                id="webhook_secret"
                type="password"
                placeholder="Deixe vazio se não configurou senha no script"
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setConfigOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={savingConfig}>
                {savingConfig && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
                Salvar configuração
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmação de Exclusão */}
      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir recebimento?</AlertDialogTitle>
            <AlertDialogDescription>
              Isso removerá o registro da{" "}
              <strong>NF {deleting?.numero_nf}</strong> ({deleting?.fornecedor_nome}) e, se estiver
              sincronizado, também apagará o evento no Google Agenda.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
