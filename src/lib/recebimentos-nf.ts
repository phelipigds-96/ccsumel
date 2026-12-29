import { supabase } from "@/integrations/supabase/client";

export type UnidadeLogistica = "CD" | "F1" | "F2" | "F3";

export const UNIDADES_ORDEM: UnidadeLogistica[] = ["CD", "F1", "F2", "F3"];

export const UNIDADES_INFO: Record<
  UnidadeLogistica,
  { codigo: UnidadeLogistica; label: string; titulo: string; descricao: string; perm: string }
> = {
  CD: {
    codigo: "CD",
    label: "Depósito",
    titulo: "Recebimentos de Notas Fiscais (Depósito)",
    descricao: "Registre entradas de mercadorias no Depósito com envio automático ao Google Agenda.",
    perm: "/logistica/cd",
  },
  F1: {
    codigo: "F1",
    label: "Esteio",
    titulo: "Recebimentos de Notas Fiscais (Esteio)",
    descricao: "Registre entradas de mercadorias em Esteio com envio automático ao Google Agenda.",
    perm: "/logistica/f1",
  },
  F2: {
    codigo: "F2",
    label: "Sapucaia",
    titulo: "Recebimentos de Notas Fiscais (Sapucaia)",
    descricao: "Registre entradas de mercadorias em Sapucaia com envio automático ao Google Agenda.",
    perm: "/logistica/f2",
  },
  F3: {
    codigo: "F3",
    label: "São Leopoldo",
    titulo: "Recebimentos de Notas Fiscais (São Leopoldo)",
    descricao: "Registre entradas de mercadorias em São Leopoldo com envio automático ao Google Agenda.",
    perm: "/logistica/f3",
  },
};

export type GoogleSyncStatus = "pendente" | "sincronizado" | "erro" | "desativado";
export type StatusRecebimento = "recebido" | "recusado";

export interface RecebimentoNF {
  id: string;
  unidade: UnidadeLogistica;
  status_recebimento: StatusRecebimento;
  numero_nf: string;
  fornecedor_id: string | null;
  fornecedor_nome: string;
  quantidade_volumes: number;
  conferente_nome: string;
  data_recebimento: string; // YYYY-MM-DD
  hora_inicio: string; // HH:mm ou HH:mm:ss
  hora_fim: string;
  tem_ocorrencia: boolean;
  ocorrencia_descricao: string;
  observacao: string;
  google_event_id: string | null;
  google_sync_status: GoogleSyncStatus;
  google_sync_error: string | null;
  created_by: string | null;
  created_by_name: string;
  created_at: string;
  updated_at: string;
}

export interface RecebimentoInput {
  unidade: UnidadeLogistica;
  status_recebimento: StatusRecebimento;
  numero_nf: string;
  fornecedor_id?: string | null;
  fornecedor_nome: string;
  quantidade_volumes: number;
  conferente_nome?: string;
  data_recebimento: string;
  hora_inicio: string;
  hora_fim: string;
  tem_ocorrencia: boolean;
  ocorrencia_descricao?: string;
  observacao?: string;
}

export interface FornecedorSugestao {
  id: string;
  codigo_interno: string;
  razao_social: string;
  nome: string;
}

export interface GoogleCalendarWebhookConfig {
  url: string;
  secret: string;
}

const table = () => supabase.from("recebimentos_nf" as any);
const settingsTable = () => supabase.from("app_settings" as any);

export function getTodayLocalIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatHora(h: string | null | undefined): string {
  if (!h) return "—";
  return String(h).slice(0, 5);
}

export function formatDataBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

async function currentUser() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export async function listRecebimentos(
  unidade?: UnidadeLogistica | UnidadeLogistica[],
): Promise<RecebimentoNF[]> {
  let q = table()
    .select("*")
    .order("data_recebimento", { ascending: false })
    .order("hora_inicio", { ascending: false })
    .limit(400);

  if (Array.isArray(unidade)) {
    if (unidade.length === 0) return [];
    if (unidade.length < 4) q = q.in("unidade", unidade);
  } else if (unidade) {
    q = q.eq("unidade", unidade);
  }

  const { data, error } = await q;
  if (error) throw error;
  return (data ?? []) as unknown as RecebimentoNF[];
}

export async function searchFornecedoresSimples(query: string): Promise<FornecedorSugestao[]> {
  let q = supabase
    .from("fornecedores")
    .select("id, codigo_interno, razao_social, nome")
    .eq("ativo", true)
    .order("razao_social", { ascending: true })
    .limit(30);

  const s = query.trim();
  if (s) {
    q = q.or(`razao_social.ilike.%${s}%,nome.ilike.%${s}%,codigo_interno.ilike.%${s}%`);
  }

  const { data, error } = await q;
  if (error) return [];
  return (data ?? []) as unknown as FornecedorSugestao[];
}

export async function getGoogleCalendarConfig(): Promise<GoogleCalendarWebhookConfig> {
  const { data } = await settingsTable()
    .select("value")
    .eq("key", "google_calendar_webhook")
    .maybeSingle();

  const val = (data as any)?.value ?? {};
  return {
    url: typeof val.url === "string" ? val.url : "",
    secret: typeof val.secret === "string" ? val.secret : "",
  };
}

export async function saveGoogleCalendarConfig(config: GoogleCalendarWebhookConfig): Promise<void> {
  const payload = {
    key: "google_calendar_webhook",
    value: {
      url: config.url.trim(),
      secret: config.secret.trim(),
    },
  };
  const { error } = await settingsTable().upsert(payload, { onConflict: "key" });
  if (error) throw error;
}

async function callAppsScript(
  config: GoogleCalendarWebhookConfig,
  body: Record<string, unknown>,
): Promise<{ ok: boolean; eventId?: string; error?: string }> {
  const res = await fetch(config.url, {
    method: "POST",
    // text/plain evita preflight CORS no Google Apps Script Web App
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      ...body,
      secret: config.secret || undefined,
    }),
  });

  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as { ok?: boolean; eventId?: string; error?: string };
    if (parsed.ok) return { ok: true, eventId: parsed.eventId };
    return { ok: false, error: parsed.error || "Resposta inesperada do Google Agenda." };
  } catch {
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status} ao chamar o Google Apps Script.` };
    }
    return { ok: false, error: "O Google Apps Script não retornou JSON válido." };
  }
}

export async function syncRecebimentoWithGoogle(
  recebimento: RecebimentoNF,
  action: "create" | "update" = recebimento.google_event_id ? "update" : "create",
): Promise<RecebimentoNF> {
  const config = await getGoogleCalendarConfig();
  if (!config.url) {
    const { data, error } = await table()
      .update({ google_sync_status: "desativado", google_sync_error: null })
      .eq("id", recebimento.id)
      .select("*")
      .single();
    if (error) return recebimento;
    return data as unknown as RecebimentoNF;
  }

  try {
    const result = await callAppsScript(config, {
      action,
      eventId: recebimento.google_event_id ?? undefined,
      data: {
        unidade: recebimento.unidade,
        status_recebimento: recebimento.status_recebimento || "recebido",
        numero_nf: recebimento.numero_nf,
        fornecedor_nome: recebimento.fornecedor_nome,
        quantidade_volumes: recebimento.quantidade_volumes,
        conferente_nome: recebimento.conferente_nome,
        data_recebimento: String(recebimento.data_recebimento).slice(0, 10),
        hora_inicio: formatHora(recebimento.hora_inicio),
        hora_fim: formatHora(recebimento.hora_fim),
        tem_ocorrencia: recebimento.tem_ocorrencia,
        ocorrencia_descricao: recebimento.ocorrencia_descricao,
        observacao: recebimento.observacao,
        created_by_name: recebimento.created_by_name,
      },
    });

    const patch = result.ok
      ? {
          google_event_id: result.eventId ?? recebimento.google_event_id,
          google_sync_status: "sincronizado" as GoogleSyncStatus,
          google_sync_error: null,
        }
      : {
          google_sync_status: "erro" as GoogleSyncStatus,
          google_sync_error: result.error ?? "Falha ao sincronizar.",
        };

    const { data } = await table().update(patch).eq("id", recebimento.id).select("*").single();
    return (data ?? { ...recebimento, ...patch }) as unknown as RecebimentoNF;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Erro de rede ao conectar ao Google Agenda.";
    const { data } = await table()
      .update({ google_sync_status: "erro", google_sync_error: msg })
      .eq("id", recebimento.id)
      .select("*")
      .single();
    return (data ?? {
      ...recebimento,
      google_sync_status: "erro",
      google_sync_error: msg,
    }) as unknown as RecebimentoNF;
  }
}

export async function createRecebimento(
  input: RecebimentoInput,
  createdByName: string,
): Promise<RecebimentoNF> {
  const user = await currentUser();
  const payload = {
    unidade: input.unidade,
    status_recebimento: input.status_recebimento,
    numero_nf: input.numero_nf.trim(),
    fornecedor_id: input.fornecedor_id ?? null,
    fornecedor_nome: input.fornecedor_nome.trim(),
    quantidade_volumes: Math.max(1, Math.round(Number(input.quantidade_volumes) || 1)),
    conferente_nome: (input.conferente_nome ?? "").trim(),
    data_recebimento: input.data_recebimento,
    hora_inicio: input.hora_inicio,
    hora_fim: input.hora_fim,
    tem_ocorrencia: input.tem_ocorrencia,
    ocorrencia_descricao: input.tem_ocorrencia ? (input.ocorrencia_descricao ?? "").trim() : "",
    observacao: (input.observacao ?? "").trim(),
    google_sync_status: "pendente" as GoogleSyncStatus,
    created_by: user?.id ?? null,
    created_by_name: createdByName.trim() || user?.email || "Usuário",
  };

  const { data, error } = await table().insert(payload).select("*").single();
  if (error) throw error;

  const created = data as unknown as RecebimentoNF;
  return syncRecebimentoWithGoogle(created, "create");
}

export async function updateRecebimento(
  id: string,
  input: RecebimentoInput,
): Promise<RecebimentoNF> {
  const payload = {
    unidade: input.unidade,
    status_recebimento: input.status_recebimento,
    numero_nf: input.numero_nf.trim(),
    fornecedor_id: input.fornecedor_id ?? null,
    fornecedor_nome: input.fornecedor_nome.trim(),
    quantidade_volumes: Math.max(1, Math.round(Number(input.quantidade_volumes) || 1)),
    conferente_nome: (input.conferente_nome ?? "").trim(),
    data_recebimento: input.data_recebimento,
    hora_inicio: input.hora_inicio,
    hora_fim: input.hora_fim,
    tem_ocorrencia: input.tem_ocorrencia,
    ocorrencia_descricao: input.tem_ocorrencia ? (input.ocorrencia_descricao ?? "").trim() : "",
    observacao: (input.observacao ?? "").trim(),
  };

  const { data, error } = await table().update(payload).eq("id", id).select("*").single();
  if (error) throw error;

  const updated = data as unknown as RecebimentoNF;
  return syncRecebimentoWithGoogle(updated, updated.google_event_id ? "update" : "create");
}

export async function deleteRecebimento(
  recebimento: RecebimentoNF,
): Promise<{ calendarDeleted: boolean; calendarError?: string }> {
  let calendarDeleted = false;
  let calendarError: string | undefined;

  if (recebimento.google_event_id) {
    try {
      const config = await getGoogleCalendarConfig();
      if (config.url) {
        const res = await fetch(config.url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "delete",
            eventId: recebimento.google_event_id,
            secret: config.secret || undefined,
          }),
        });
        const text = await res.text();
        try {
          const parsed = JSON.parse(text) as { ok?: boolean; deleted?: boolean; error?: string };
          if (parsed.ok) {
            calendarDeleted = parsed.deleted !== false;
            if (!calendarDeleted) {
              calendarError = "Evento não encontrado na agenda configurada.";
            }
          } else {
            calendarError = parsed.error || "Falha ao remover da agenda.";
          }
        } catch {
          calendarError = res.ok ? "Resposta inválida do script." : `HTTP ${res.status}`;
        }
      }
    } catch (err) {
      calendarError = err instanceof Error ? err.message : "Erro ao conectar ao Google Agenda.";
    }
  }

  const { error } = await table().delete().eq("id", recebimento.id);
  if (error) throw error;

  return { calendarDeleted, calendarError };
}
