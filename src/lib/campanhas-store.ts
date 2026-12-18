import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const mapFilial = (f: string) => {
  if (f === "Filial 01" || f === "Filial 1") return "Filial Esteio";
  if (f === "Filial 02" || f === "Filial 2") return "Filial Sapucaia";
  if (f === "Filial 03" || f === "Filial 3") return "Filial São Leopoldo";
  return f;
};

export const formatFiliais = (filiais?: string[], defaultText = "Todas as filiais") => {
  if (!filiais || filiais.length === 0) return defaultText;
  const nomes = filiais.map((f) => mapFilial(f).replace(/^Filial\s+/i, "").trim());
  if (nomes.length === 1) {
    const nome = nomes[0];
    return nome.toLowerCase() === "matriz" ? "Matriz" : `Filial ${nome}`;
  }
  return `Filiais: ${nomes.join(", ")}`;
};

export type Status = "Ativa" | "Programada" | "Encerrada" | "Rascunho";

export type ChecklistStatus = "Pendente" | "Concluída";

export interface ChecklistItem {
  id: string;
  task: string;
  status: ChecklistStatus;
}

export const CHECKLIST_PADRAO: string[] = [
  "Coletar produtos",
  "Precificar ofertas",
  "Cadastrar ofertas no sistema",
  "Criar encarte digital",
  "Criar cartaz físico",
];

export function criarChecklistPadrao(): ChecklistItem[] {
  return CHECKLIST_PADRAO.map((task) => ({
    id: crypto.randomUUID(),
    task,
    status: "Pendente",
  }));
}

export interface MaterialApoio {
  path: string;
  nome: string;
  tipo: string;
  tamanho: number;
}

export interface Campanha {
  id: string;
  nome: string;
  descricao: string;
  dataInicial: string;
  dataFinal: string;
  status: Status;
  filiais: string[];
  clubeSumel: boolean;
  materiais: MaterialApoio[];
  checklist: ChecklistItem[];
}

export type TipoPromocaoOferta = "simples" | "a_partir_de" | "a_cada";

export interface Oferta {
  id: string;
  campanhaId: string;
  codigo: string;
  gtin: string;
  gtinsCresceVendas: string;
  descricao: string;
  fornecedor: string;
  categoria: string;
  precoNormal: number;
  custo: number;
  precoPromocional: number;
  tipoPromocao: TipoPromocaoOferta;
  quantidadeMinima: number;
  clubeSumel: boolean;
  dataInicial: string;
  dataFinal: string;
  filiais: string[];
  corredor: string;
  estoque: number;
  margem: number;
  status: Status;
  selloutTemVerba: boolean;
  selloutFornecedor: string;
  selloutValor: number;
  selloutObs: string;
}

export interface Acerto {
  quantidadeVendida: number;
  registradoEm: string;
  baixado: boolean;
  baixadoEm: string | null;
}

type State = { campanhas: Campanha[]; ofertas: Oferta[]; acertos: Record<string, Acerto>; carregando: boolean };

const emptyState: State = { campanhas: [], ofertas: [], acertos: {}, carregando: true };

let state: State = emptyState;
const listeners = new Set<() => void>();
const emit = () => {
  state = { ...state };
  listeners.forEach((l) => l());
};

/* ---------- mapeamento banco <-> app ---------- */

const toCampanha = (r: any): Campanha => {
  const checklist = Array.isArray(r.checklist) ? r.checklist : [];
  
  // Garantir que o checklist padrão exista e esteja na ordem correta
  let finalChecklist: ChecklistItem[] = [];
  
  if (checklist.length === 0) {
    finalChecklist = criarChecklistPadrao();
  } else {
    // Se já existe, garantimos que todas as tarefas padrão estejam presentes
    // e removemos eventuais tarefas extras que não pertencem ao padrão fixo
    finalChecklist = CHECKLIST_PADRAO.map(taskName => {
      const existing = (checklist as any[]).find(item => item.task === taskName);
      return existing || { id: crypto.randomUUID(), task: taskName, status: "Pendente" as ChecklistStatus };
    });
  }

  return {
    id: r.id,
    nome: r.nome ?? "",
    descricao: r.descricao ?? "",
    dataInicial: r.data_inicial ?? "",
    dataFinal: r.data_final ?? "",
    status: (r.status ?? "Rascunho") as Status,
    filiais: Array.isArray(r.filiais) ? r.filiais : [],
    clubeSumel: !!r.clube_sumel,
    materiais: Array.isArray(r.materiais) ? r.materiais : [],
    checklist: finalChecklist,
  };
};

const fromCampanha = (c: Campanha) => ({
  id: c.id,
  nome: c.nome,
  descricao: c.descricao ?? "",
  data_inicial: c.dataInicial || null,
  data_final: c.dataFinal || null,
  status: c.status,
  filiais: c.filiais ?? [],
  clube_sumel: !!c.clubeSumel,
  materiais: c.materiais ?? [],
  checklist: c.checklist ?? [],
});

const toOferta = (r: any): Oferta => ({
  id: r.id,
  campanhaId: r.campanha_id,
  codigo: r.codigo ?? "",
  gtin: r.gtin ?? "",
  gtinsCresceVendas: r.gtins_cresce_vendas ?? "",
  descricao: r.descricao ?? "",
  fornecedor: r.fornecedor ?? "",
  categoria: r.categoria ?? "",
  precoNormal: Number(r.preco_normal ?? 0),
  custo: Number(r.custo ?? 0),
  precoPromocional: Number(r.preco_promocional ?? 0),
  tipoPromocao: ((r.tipo_promocao as TipoPromocaoOferta) || "simples"),
  quantidadeMinima: Math.max(Number(r.quantidade_minima ?? 1), 1),
  clubeSumel: !!r.clube_sumel,
  dataInicial: r.data_inicial ?? "",
  dataFinal: r.data_final ?? "",
  filiais: Array.isArray(r.filiais) ? r.filiais : [],
  corredor: r.corredor ?? "",
  estoque: Number(r.estoque ?? 0),
  margem: Number(r.margem ?? 0),
  status: (r.status ?? "Rascunho") as Status,
  selloutTemVerba: !!r.sellout_tem_verba,
  selloutFornecedor: r.sellout_fornecedor ?? "",
  selloutValor: Number(r.sellout_valor ?? 0),
  selloutObs: r.sellout_obs ?? "",
});

const toNum = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const fromOferta = (o: Oferta) => ({
  id: o.id,
  campanha_id: o.campanhaId,
  codigo: o.codigo ?? "",
  gtin: o.gtin ?? "",
  gtins_cresce_vendas: o.gtinsCresceVendas ?? "",
  descricao: o.descricao ?? "",
  fornecedor: o.fornecedor ?? "",
  categoria: o.categoria ?? "",
  preco_normal: toNum(o.precoNormal),
  custo: toNum(o.custo),
  preco_promocional: toNum(o.precoPromocional),
  tipo_promocao: o.tipoPromocao || "simples",
  quantidade_minima: Math.max(toNum(o.quantidadeMinima, 1), 1),
  clube_sumel: !!o.clubeSumel,
  data_inicial: o.dataInicial || null,
  data_final: o.dataFinal || null,
  filiais: o.filiais ?? [],
  corredor: o.corredor ?? "",
  estoque: toNum(o.estoque),
  margem: toNum(o.margem),
  status: o.status,
  sellout_tem_verba: !!o.selloutTemVerba,
  sellout_fornecedor: o.selloutFornecedor ?? "",
  sellout_valor: toNum(o.selloutValor),
  sellout_obs: o.selloutObs ?? "",
});

export function getMecanicaLabel(tipo: TipoPromocaoOferta = "simples"): string {
  switch (tipo) {
    case "a_partir_de":
      return "A partir de X unidades (Atacado)";
    case "a_cada":
      return "A cada X unidades (Combo)";
    default:
      return "Preço Direto (tradicional)";
  }
}

export function fmtCondicaoOferta(o: {
  tipoPromocao?: TipoPromocaoOferta;
  quantidadeMinima?: number;
  precoPromocional: number;
}): string {
  const tipo = o.tipoPromocao || "simples";
  const qtd = Math.max(Number(o.quantidadeMinima) || 1, 1);
  const preco = Number(o.precoPromocional) || 0;

  if (tipo === "a_partir_de") {
    return `A partir de ${qtd} un: R$ ${preco.toFixed(2).replace(".", ",")} cada`;
  }
  if (tipo === "a_cada") {
    const total = qtd * preco;
    return `A cada ${qtd} un: R$ ${preco.toFixed(2).replace(".", ",")} cada (${qtd} un por R$ ${total.toFixed(2).replace(".", ",")})`;
  }
  return `R$ ${preco.toFixed(2).replace(".", ",")}`;
}

/* ---------- fila de escrita & carregamento paginado ---------- */

let carregado = false;
let loadInFlight: Promise<void> | null = null;
let writeQueue: Promise<void> = Promise.resolve();
let pendingWrites = 0;
let writeVersion = 0;

function enqueueWrite(task: () => Promise<void>): Promise<void> {
  pendingWrites++;
  writeVersion++;
  const run = writeQueue.then(task, task);
  writeQueue = run.finally(() => {
    pendingWrites = Math.max(0, pendingWrites - 1);
  });
  return run;
}

async function fetchAllRows(
  table: string,
  order?: { column: string; ascending: boolean },
): Promise<any[]> {
  const PAGE_SIZE = 1000;
  const all: any[] = [];
  let from = 0;

  while (true) {
    let query = supabase.from(table as any).select("*");
    if (order) {
      query = query.order(order.column, { ascending: order.ascending });
    }
    if (table === "acertos") {
      query = query.order("oferta_id", { ascending: true });
    } else {
      query = query.order("id", { ascending: true });
    }
    const { data, error } = await query.range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    const rows = (data ?? []) as any[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return all;
}

export async function carregarCampanhas() {
  if (typeof window === "undefined") return;
  if (loadInFlight) return loadInFlight;

  loadInFlight = (async () => {
    await writeQueue.catch(() => {});
    const versionAtStart = writeVersion;

    const [camps, ofs, acs] = await Promise.all([
      fetchAllRows("campanhas", { column: "data_inicial", ascending: false }),
      fetchAllRows("ofertas", { column: "created_at", ascending: false }),
      fetchAllRows("acertos"),
    ]);

    // Se houve nova escrita local enquanto consultávamos o banco, não sobrescreve o estado em memória
    if (writeVersion !== versionAtStart || pendingWrites > 0) {
      if (state.carregando) {
        state = { ...state, carregando: false };
        emit();
      }
      return;
    }

    const acertos: Record<string, Acerto> = {};
    for (const a of acs) {
      acertos[a.oferta_id] = {
        quantidadeVendida: Number(a.quantidade_vendida ?? 0),
        registradoEm: a.registrado_em ?? new Date().toISOString(),
        baixado: Boolean(a.baixado),
        baixadoEm: a.baixado_em ?? null,
      };
    }
    state = {
      campanhas: camps.map(toCampanha),
      ofertas: ofs.map(toOferta),
      acertos,
      carregando: false,
    };
    emit();
    void alinharOfertasComCampanhas();
  })().finally(() => {
    loadInFlight = null;
  });

  return loadInFlight;
}

/**
 * Mantém as datas e o status das ofertas alinhados com a campanha pai.
 * Se a campanha for prorrogada ou tiver datas alteradas, propaga para as ofertas.
 * Persiste no banco apenas as ofertas que estiverem divergentes.
 */
async function alinharOfertasComCampanhas() {
  const campanhasMap = new Map(state.campanhas.map((c) => [c.id, c]));
  const divergentes = state.ofertas.filter((o) => {
    const c = campanhasMap.get(o.campanhaId);
    if (!c) return false;
    const s = statusCampanha(c);
    const dataIniDiverge = Boolean(c.dataInicial && o.dataInicial !== c.dataInicial);
    const dataFimDiverge = Boolean(c.dataFinal && o.dataFinal !== c.dataFinal);
    const statusDiverge = o.status !== s;
    return dataIniDiverge || dataFimDiverge || statusDiverge;
  });

  if (!divergentes.length) return;

  const next = state.ofertas.map((o) => {
    const c = campanhasMap.get(o.campanhaId);
    if (!c) return o;
    const s = statusCampanha(c);
    const dataInicial = c.dataInicial || o.dataInicial;
    const dataFinal = c.dataFinal || o.dataFinal;
    return { ...o, dataInicial, dataFinal, status: s };
  });

  state = { ...state, ofertas: next };
  emit();

  const alterados = divergentes.map((o) => {
    const c = campanhasMap.get(o.campanhaId)!;
    return {
      ...o,
      dataInicial: c.dataInicial || o.dataInicial,
      dataFinal: c.dataFinal || o.dataFinal,
      status: statusCampanha(c),
    };
  });

  void enqueueWrite(async () => {
    const payloads = alterados.map(fromOferta);
    for (let i = 0; i < payloads.length; i += 200) {
      const slice = payloads.slice(i, i + 200);
      const { error } = await supabase.from("ofertas" as any).upsert(slice);
      if (error) {
        console.error("[campanhasStore] Erro ao alinhar ofertas com campanhas:", error);
        break;
      }
    }
  });
}


function ensureLoaded() {
  if (carregado || typeof window === "undefined") return;
  carregado = true;
  void carregarCampanhas().catch((err) => {
    console.error("[campanhasStore] Erro no carregamento inicial:", err);
    state = { ...state, carregando: false };
    emit();
  });
}

/* ---------- persistência por diferença ---------- */

async function syncCampanhas(prev: Campanha[], next: Campanha[]) {
  const prevMap = new Map(prev.map((c) => [c.id, c]));
  const nextMap = new Map(next.map((c) => [c.id, c]));
  const removidos = prev.filter((c) => !nextMap.has(c.id)).map((c) => c.id);
  const alterados = next.filter((c) => {
    const p = prevMap.get(c.id);
    return !p || JSON.stringify(p) !== JSON.stringify(c);
  });

  if (removidos.length) {
    for (let i = 0; i < removidos.length; i += 200) {
      const slice = removidos.slice(i, i + 200);
      const { error } = await supabase.from("campanhas" as any).delete().in("id", slice);
      if (error) {
        console.error("[campanhasStore] Error deleting campanhas:", error);
        throw new Error(error.message || "Falha ao excluir campanha(s) no servidor.");
      }
    }
  }

  if (alterados.length) {
    const payloads = alterados.map(fromCampanha);
    for (let i = 0; i < payloads.length; i += 200) {
      const slice = payloads.slice(i, i + 200);
      const { error } = await supabase.from("campanhas" as any).upsert(slice);
      if (error) {
        console.error("[campanhasStore] Error upserting campanhas:", error);
        throw new Error(error.message || "Falha ao salvar campanha(s) no servidor.");
      }
    }
  }
}

async function syncOfertas(prev: Oferta[], next: Oferta[]) {
  const prevMap = new Map(prev.map((o) => [o.id, o]));
  const nextMap = new Map(next.map((o) => [o.id, o]));
  const removidos = prev.filter((o) => !nextMap.has(o.id)).map((o) => o.id);
  const alterados = next.filter((o) => {
    const p = prevMap.get(o.id);
    return !p || JSON.stringify(p) !== JSON.stringify(o);
  });

  if (removidos.length) {
    for (let i = 0; i < removidos.length; i += 200) {
      const slice = removidos.slice(i, i + 200);
      const { error } = await supabase.from("ofertas" as any).delete().in("id", slice);
      if (error) {
        console.error("[campanhasStore] Error deleting ofertas:", error);
        throw new Error(error.message || "Falha ao excluir oferta(s) no servidor.");
      }
    }
  }

  if (alterados.length) {
    const payloads = alterados.map(fromOferta);
    for (let i = 0; i < payloads.length; i += 200) {
      const slice = payloads.slice(i, i + 200);
      const { error } = await supabase.from("ofertas" as any).upsert(slice);
      if (error) {
        console.error("[campanhasStore] Error upserting ofertas:", error);
        throw new Error(error.message || "Falha ao salvar oferta(s) no servidor.");
      }
    }
  }
}

export const campanhasStore = {
  get: () => state,
  subscribe: (fn: () => void) => {
    ensureLoaded();
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  reload: () => carregarCampanhas(),
  setCampanhas: (updater: (prev: Campanha[]) => Campanha[]) => {
    const prev = state.campanhas;
    const next = updater(prev);
    const prevMap = new Map(prev.map((c) => [c.id, c]));

    // Propaga automaticamente alterações de data da campanha para suas ofertas
    let nextOfertas = state.ofertas;
    const ofertasAlteradas: Oferta[] = [];

    const campanhasComDatasAlteradas = next.filter((c) => {
      const p = prevMap.get(c.id);
      return p && (p.dataInicial !== c.dataInicial || p.dataFinal !== c.dataFinal);
    });

    if (campanhasComDatasAlteradas.length > 0) {
      const dataMap = new Map(campanhasComDatasAlteradas.map((c) => [c.id, { ini: c.dataInicial, fim: c.dataFinal, status: statusCampanha(c) }]));
      nextOfertas = state.ofertas.map((o) => {
        const d = dataMap.get(o.campanhaId);
        if (d) {
          const updatedO = { ...o, dataInicial: d.ini, dataFinal: d.fim, status: d.status };
          ofertasAlteradas.push(updatedO);
          return updatedO;
        }
        return o;
      });
    }

    state = { ...state, campanhas: next, ofertas: nextOfertas };
    emit();

    void enqueueWrite(async () => {
      await syncCampanhas(prev, next);
      if (ofertasAlteradas.length > 0) {
        const payloads = ofertasAlteradas.map(fromOferta);
        for (let i = 0; i < payloads.length; i += 200) {
          const slice = payloads.slice(i, i + 200);
          const { error } = await supabase.from("ofertas" as any).upsert(slice);
          if (error) {
            console.error("[campanhasStore] Error propagating dates to ofertas:", error);
            throw new Error(error.message || "Falha ao atualizar datas das ofertas.");
          }
        }
      }
    }).catch((err) => {
      console.error("[campanhasStore] syncCampanhas FAILED:", err);
      const msg = err instanceof Error ? err.message : "Erro ao salvar campanha no banco.";
      toast.error("Erro ao sincronizar campanha", { description: msg });
    });
  },
  setOfertas: (updater: (prev: Oferta[]) => Oferta[]) => {
    const prev = state.ofertas;
    const next = updater(prev);
    state = { ...state, ofertas: next };
    emit();
    void enqueueWrite(() => syncOfertas(prev, next)).catch((err) => {
      console.error("[campanhasStore] syncOfertas FAILED:", err);
      const msg = err instanceof Error ? err.message : "Erro ao salvar oferta no banco.";
      toast.error("Erro ao salvar oferta no servidor", { description: msg });
    });
  },
  setAcerto: (ofertaId: string, quantidadeVendida: number) => {
    const registradoEm = new Date().toISOString();
    const anterior = state.acertos[ofertaId];
    const baixado = anterior?.baixado ?? false;
    const baixadoEm = anterior?.baixadoEm ?? null;
    state = {
      ...state,
      acertos: {
        ...state.acertos,
        [ofertaId]: { quantidadeVendida, registradoEm, baixado, baixadoEm },
      },
    };
    emit();
    void supabase.from("acertos" as any).upsert({
      oferta_id: ofertaId,
      quantidade_vendida: quantidadeVendida,
      registrado_em: registradoEm,
      baixado,
      baixado_em: baixadoEm,
    });
  },
  setBaixaAcerto: (ofertaId: string, baixado: boolean) => {
    const anterior = state.acertos[ofertaId];
    const quantidadeVendida = anterior?.quantidadeVendida ?? 0;
    const registradoEm = anterior?.registradoEm ?? new Date().toISOString();
    const baixadoEm = baixado ? new Date().toISOString() : null;
    state = {
      ...state,
      acertos: {
        ...state.acertos,
        [ofertaId]: { quantidadeVendida, registradoEm, baixado, baixadoEm },
      },
    };
    emit();
    void supabase.from("acertos" as any).upsert({
      oferta_id: ofertaId,
      quantidade_vendida: quantidadeVendida,
      registrado_em: registradoEm,
      baixado,
      baixado_em: baixadoEm,
    });
  },
};

const serverSnap: State = { campanhas: [], ofertas: [], acertos: {}, carregando: true };

export function useCampanhasStore(): State {
  return useSyncExternalStore(campanhasStore.subscribe, campanhasStore.get, () => serverSnap);
}

/** Today's date (local) as YYYY-MM-DD. */
export const todayIso = () => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Classify a campaign based on the draft flag and its dates. */
export function categoriaCampanha(c: Campanha): "rascunho" | "encerrada" | "futura" | "ativa" {
  const hoje = todayIso();
  if (c.status === "Rascunho") return "rascunho";
  if (c.dataFinal && c.dataFinal < hoje) return "encerrada";
  if (c.dataInicial && c.dataInicial > hoje) return "futura";
  return "ativa";
}

/** Status derived from the campaign dates (or "Rascunho" when marked as draft). */
export function statusCampanha(c: Campanha): Status {
  const cat = categoriaCampanha(c);
  return cat === "rascunho" ? "Rascunho" : cat === "encerrada" ? "Encerrada" : cat === "futura" ? "Programada" : "Ativa";
}
