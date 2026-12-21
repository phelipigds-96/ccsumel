import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";

export type DegustacaoStatus = Database["public"]["Enums"]["degustacao_status"];
export type Degustacao = Database["public"]["Tables"]["degustacoes"]["Row"];
export type DegustacaoInsert = Database["public"]["Tables"]["degustacoes"]["Insert"];
export type DegustacaoUpdate = Database["public"]["Tables"]["degustacoes"]["Update"];

export type DegustacaoProduto = Database["public"]["Tables"]["degustacao_produtos"]["Row"];
export type DegustacaoProdutoInsert = Database["public"]["Tables"]["degustacao_produtos"]["Insert"];
export type DegustacaoProdutoUpdate = Database["public"]["Tables"]["degustacao_produtos"]["Update"];

export type DegustacaoHistorico = Database["public"]["Tables"]["degustacoes_historico"]["Row"];

export function getDegustacaoHistoricoDetalhes(historico: DegustacaoHistorico) {
  const dados = historico.dados_novos;
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    return { produtoDescricao: "", justificativa: "" };
  }

  const record = dados as Record<string, unknown>;
  const produtoDescricao = record["produto_descricao"];
  const justificativa = record["justificativa"];
  return {
    produtoDescricao: typeof produtoDescricao === "string" ? produtoDescricao : "",
    justificativa: typeof justificativa === "string" ? justificativa : "",
  };
}

export const DEGUSTACAO_STATUS_LIST: DegustacaoStatus[] = [
  "Programada",
  "Ativa",
  "Aguardando Resultados",
  "Concluída",
  "Cancelada",
];

/**
 * Retorna a data de hoje (local) no formato YYYY-MM-DD.
 */
export function getTodayDegustacaoIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Retorna o status de negócio real (efetivo) de uma degustação baseado em:
 * 1. Resultados de venda lançados: Se já foram registradas vendas (quantidade_total_vendida > 0 ou faturamento > 0),
 *    a degustação já ocorreu e está em apuração ("Aguardando Resultados").
 * 2. Passagem da data: Se a data do evento já passou (data < hoje), está em "Aguardando Resultados".
 * 3. Evento no dia de hoje:
 *    - Se o horário de término já passou hoje, avança para "Aguardando Resultados".
 *    - Se o horário de início já passou (ou está ocorrendo), avança para "Ativa".
 *    - Se o horário de início é futuro hoje, permanece "Programada".
 * 4. Concluída e Cancelada são estados terminais definitivos e nunca mudam.
 */
export function getStatusEfetivoDegustacao(d: {
  data: string;
  status: DegustacaoStatus;
  horario_inicio?: string | null;
  horario_fim?: string | null;
  quantidade_total_vendida?: number | string | null;
  faturamento_total_calculado?: number | string | null;
}): DegustacaoStatus {
  if (d.status === "Concluída" || d.status === "Cancelada") {
    return d.status;
  }

  const qtdVendida = Number(d.quantidade_total_vendida) || 0;
  const fatCalculado = Number(d.faturamento_total_calculado) || 0;

  // 1. Se já foram informadas vendas/resultados na degustação, ela já ocorreu e está em apuração
  if (qtdVendida > 0 || fatCalculado > 0) {
    return "Aguardando Resultados";
  }

  const hoje = getTodayDegustacaoIso();

  // 2. Se a data do evento já passou (dias anteriores a hoje)
  if (d.data < hoje) {
    return "Aguardando Resultados";
  }

  // 3. Se o evento está agendado para o dia de hoje
  if (d.data === hoje) {
    const agora = new Date();
    const horaAtual = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}:${String(agora.getSeconds()).padStart(2, "0")}`;

    // Se possui horário de término e esse horário já passou hoje
    if (d.horario_fim && d.horario_fim <= horaAtual) {
      return "Aguardando Resultados";
    }

    // Se possui horário de início e esse horário já iniciou hoje
    if (d.horario_inicio && d.horario_inicio <= horaAtual) {
      if (d.status === "Programada") {
        return "Ativa";
      }
    }
  }

  return d.status;
}

export const LOJAS_DEGUSTACOES = [
  "Matriz",
  "Filial Esteio",
  "Filial Sapucaia",
  "Filial São Leopoldo",
] as const;

export interface DegustacaoFilters {
  loja?: string;
  status?: DegustacaoStatus | "TODOS";
  dataInicio?: string; // YYYY-MM-DD
  dataFim?: string; // YYYY-MM-DD
  search?: string;
}

export interface DegustacaoWithProdutosCount extends Degustacao {
  produtos_count?: number;
}

/**
 * Lista as degustações com filtros opcionais de loja, status, período e busca textual.
 * Visível globalmente para todos os usuários autenticados.
 */
export async function listDegustacoes(
  filters: DegustacaoFilters = {},
): Promise<DegustacaoWithProdutosCount[]> {
  let query = supabase
    .from("degustacoes")
    .select("*, degustacao_produtos(count)")
    .order("data", { ascending: false })
    .order("horario_inicio", { ascending: true, nullsFirst: false });

  if (filters.loja && filters.loja !== "TODAS") {
    query = query.eq("loja", filters.loja);
  }

  if (filters.dataInicio) {
    query = query.gte("data", filters.dataInicio);
  }

  if (filters.dataFim) {
    query = query.lte("data", filters.dataFim);
  }

  const s = filters.search?.trim();
  if (s) {
    // Busca flexível por nome, fornecedor ou responsável
    query = query.or(
      `nome.ilike.%${s}%,fornecedor_nome.ilike.%${s}%,responsavel_nome.ilike.%${s}%,loja.ilike.%${s}%`,
    );
  }

  const { data, error } = await query;
  if (error) {
    console.error("Erro ao listar degustações:", error);
    throw error;
  }

  const rows = (data ?? []).map((row: any) => {
    const produtosCount = Array.isArray(row.degustacao_produtos)
      ? (row.degustacao_produtos[0]?.count ?? 0)
      : 0;
    const { degustacao_produtos, ...rest } = row;
    const effectiveStatus = getStatusEfetivoDegustacao(rest);

    // Se a data já passou e o status no banco ainda estiver como 'Programada' ou 'Ativa',
    // sincronizamos em background para persistir o avanço para 'Aguardando Resultados'
    if (
      rest.status !== effectiveStatus &&
      (rest.status === "Programada" || rest.status === "Ativa")
    ) {
      supabase
        .from("degustacoes")
        .update({ status: effectiveStatus, updated_at: new Date().toISOString() })
        .eq("id", rest.id)
        .then(({ error: syncErr }) => {
          if (syncErr) {
            console.warn(
              `[degustacoes] Sincronização de status para degustação ${rest.id}:`,
              syncErr.message,
            );
          }
        });
    }

    return {
      ...rest,
      status: effectiveStatus,
      produtos_count: produtosCount,
    } as DegustacaoWithProdutosCount;
  });

  // Filtra por status em memória usando o status de negócio real (efetivo)
  if (filters.status && filters.status !== "TODOS") {
    return rows.filter((r) => r.status === filters.status);
  }

  return rows;
}

/**
 * Obtém uma única degustação pelo ID.
 */
export async function getDegustacaoById(id: string): Promise<Degustacao | null> {
  const { data, error } = await supabase.from("degustacoes").select("*").eq("id", id).maybeSingle();

  if (error) {
    console.error("Erro ao obter degustação por ID:", error);
    throw error;
  }

  if (!data) return null;

  const effectiveStatus = getStatusEfetivoDegustacao(data);
  if (
    data.status !== effectiveStatus &&
    (data.status === "Programada" || data.status === "Ativa")
  ) {
    supabase
      .from("degustacoes")
      .update({ status: effectiveStatus, updated_at: new Date().toISOString() })
      .eq("id", data.id)
      .then();
    return { ...data, status: effectiveStatus };
  }

  return data;
}

/**
 * Cria uma nova degustação. Restrito a administradores ativos (Master).
 */
export async function createDegustacao(payload: DegustacaoInsert): Promise<Degustacao> {
  const { data, error } = await supabase
    .from("degustacoes")
    .insert({
      ...payload,
      status: payload.status ?? "Programada",
      faturamento_total_calculado: 0,
      quantidade_total_vendida: 0,
    })
    .select()
    .single();

  if (error) {
    console.error("Erro ao criar degustação:", error);
    throw error;
  }

  return data;
}

/**
 * Atualiza dados de uma degustação existente.
 * Se a degustação já estiver concluída ou se for alteração estrutural, a justificativa é obrigatória.
 */
export async function updateDegustacao(
  id: string,
  patch: DegustacaoUpdate,
  justificativa?: string,
): Promise<Degustacao> {
  const updatePayload: DegustacaoUpdate = {
    ...patch,
    updated_at: new Date().toISOString(),
  };

  if (justificativa?.trim()) {
    updatePayload.justificativa_alteracao = justificativa.trim();
  }

  const { data, error } = await supabase
    .from("degustacoes")
    .update(updatePayload)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Erro ao atualizar degustação:", error);
    throw error;
  }

  return data;
}

/**
 * Cancela uma degustação. Exige obrigatoriamente justificativa.
 */
export async function cancelDegustacao(id: string, justificativa: string): Promise<Degustacao> {
  if (!justificativa || !justificativa.trim()) {
    throw new Error("Justificativa é obrigatória para cancelar uma degustação.");
  }

  return updateDegustacao(
    id,
    {
      status: "Cancelada",
      justificativa_alteracao: justificativa.trim(),
    },
    justificativa.trim(),
  );
}

/**
 * Conclui uma degustação após a execução, validando que possui produtos associados.
 */
export async function concluirDegustacao(
  id: string,
  params: {
    observacoesResultados?: string;
    justificativa?: string;
    userName?: string;
  } = {},
): Promise<Degustacao> {
  // 1. Validar se existem produtos cadastrados
  const produtos = await listDegustacaoProdutos(id);
  if (!produtos || produtos.length === 0) {
    throw new Error(
      "Não é possível concluir uma degustação sem produtos vinculados. Adicione pelo menos um produto antes de concluir.",
    );
  }

  // 2. Se a degustação no banco estiver em 'Programada' ou 'Ativa', transitamos para 'Aguardando Resultados'
  // primeiro para satisfazer a máquina de estados do banco (fn_degustacoes_audit proíbe ir de Programada direto para Concluída)
  const { data: current } = await supabase
    .from("degustacoes")
    .select("status")
    .eq("id", id)
    .single();

  if (current && (current.status === "Programada" || current.status === "Ativa")) {
    const { error: prepErr } = await supabase
      .from("degustacoes")
      .update({ status: "Aguardando Resultados", updated_at: new Date().toISOString() })
      .eq("id", id);
    if (prepErr) {
      console.warn("Transição preparatória para Aguardando Resultados:", prepErr.message);
    }
  }

  const patch: DegustacaoUpdate = {
    status: "Concluída",
    resultado_registrado_em: new Date().toISOString(),
    observacoes_resultados: params.observacoesResultados ?? "",
    resultado_registrado_por_nome: params.userName ?? "Usuário Master",
  };

  if (params.justificativa?.trim()) {
    patch.justificativa_alteracao = params.justificativa.trim();
  }

  return updateDegustacao(id, patch, params.justificativa);
}

/**
 * Reabre uma degustação concluída ou cancelada, exigindo justificativa.
 */
export async function reabrirDegustacao(
  id: string,
  novoStatus: "Programada" | "Ativa" | "Aguardando Resultados",
  justificativa: string,
): Promise<Degustacao> {
  if (!justificativa || !justificativa.trim()) {
    throw new Error("Justificativa é obrigatória para reabrir ou alterar o status da degustação.");
  }

  return updateDegustacao(
    id,
    {
      status: novoStatus,
      justificativa_alteracao: justificativa.trim(),
    },
    justificativa.trim(),
  );
}

/**
 * Transição de status comum (ex: Programada -> Ativa, Ativa -> Aguardando Resultados).
 */
export async function mudarStatusDegustacao(
  id: string,
  novoStatus: DegustacaoStatus,
  justificativa?: string,
): Promise<Degustacao> {
  if (novoStatus === "Cancelada") {
    if (!justificativa?.trim()) {
      throw new Error("Justificativa é obrigatória para cancelar uma degustação.");
    }
    return cancelDegustacao(id, justificativa);
  }

  if (novoStatus === "Concluída") {
    return concluirDegustacao(id, { justificativa });
  }

  return updateDegustacao(id, { status: novoStatus }, justificativa);
}

// ========================================================
// PRODUTOS DA DEGUSTAÇÃO
// ========================================================

/**
 * Lista todos os produtos vinculados a uma degustação.
 */
export async function listDegustacaoProdutos(degustacaoId: string): Promise<DegustacaoProduto[]> {
  const { data, error } = await supabase
    .from("degustacao_produtos")
    .select("*")
    .eq("degustacao_id", degustacaoId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Erro ao listar produtos da degustação:", error);
    throw error;
  }

  return data ?? [];
}

/**
 * Adiciona um produto à degustação.
 * Calcula automaticamente o faturamento_total = preco_praticado * quantidade_vendida.
 */
export async function addDegustacaoProduto(
  payload: DegustacaoProdutoInsert,
  justificativa?: string,
): Promise<DegustacaoProduto> {
  const qtd = Number(payload.quantidade_vendida) || 0;
  const preco = Number(payload.preco_praticado) || 0;
  const faturamento = Number((qtd * preco).toFixed(2));

  const insertData: DegustacaoProdutoInsert = {
    ...payload,
    quantidade_vendida: qtd,
    preco_praticado: preco,
    faturamento_total: faturamento,
  };

  const { data, error } = await supabase
    .from("degustacao_produtos")
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error("Erro ao adicionar produto à degustação:", error);
    throw error;
  }

  // Se houver justificativa (ex: alteração pós-conclusão), registrar na auditoria
  if (justificativa?.trim()) {
    try {
      const { data: degustacao } = await supabase
        .from("degustacoes")
        .select("status, nome")
        .eq("id", payload.degustacao_id)
        .single();

      await supabase.from("degustacoes_historico").insert({
        degustacao_id: payload.degustacao_id,
        status_anterior: degustacao?.status || "Concluída",
        status_novo: degustacao?.status || "Concluída",
        acao: "Inclusão de Produto",
        observacao: `Produto adicionado: ${data.descricao}`,
        dados_novos: {
          degustacao_nome: degustacao?.nome || "Degustação",
          produto_id: data.produto_id,
          produto_descricao: data.descricao,
          justificativa: justificativa.trim(),
        },
        changed_by_name: "Master",
      });
    } catch (e) {
      console.warn("Auditoria de justificativa manual:", e);
    }
  }

  return data;
}

/**
 * Atualiza um produto da degustação (preço praticado, quantidade vendida, observações).
 */
export async function updateDegustacaoProduto(
  id: string,
  patch: DegustacaoProdutoUpdate,
  justificativa?: string,
): Promise<DegustacaoProduto> {
  const updateData: DegustacaoProdutoUpdate = {
    ...patch,
    updated_at: new Date().toISOString(),
  };

  if (patch.preco_praticado !== undefined || patch.quantidade_vendida !== undefined) {
    const qtd = Number(patch.quantidade_vendida) || 0;
    const preco = Number(patch.preco_praticado) || 0;
    updateData.faturamento_total = Number((qtd * preco).toFixed(2));
  }

  const { data, error } = await supabase
    .from("degustacao_produtos")
    .update(updateData)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Erro ao atualizar produto da degustação:", error);
    throw error;
  }

  if (justificativa?.trim() && data) {
    try {
      const { data: degustacao } = await supabase
        .from("degustacoes")
        .select("status, nome")
        .eq("id", data.degustacao_id)
        .single();

      await supabase.from("degustacoes_historico").insert({
        degustacao_id: data.degustacao_id,
        status_anterior: degustacao?.status || "Concluída",
        status_novo: degustacao?.status || "Concluída",
        acao: "Ajuste de Vendas do Item",
        observacao: `Produto alterado: ${data.descricao}`,
        dados_novos: {
          degustacao_nome: degustacao?.nome || "Degustação",
          produto_id: data.produto_id,
          produto_descricao: data.descricao,
          justificativa: justificativa.trim(),
        },
        changed_by_name: "Master",
      });
    } catch (e) {
      console.warn("Auditoria de justificativa manual:", e);
    }
  }

  return data;
}

/**
 * Remove um produto da degustação.
 */
export async function deleteDegustacaoProduto(
  id: string,
  degustacaoId: string,
  justificativa?: string,
): Promise<void> {
  let produtoDesc = "";
  let produtoId: string | null = null;
  if (justificativa?.trim()) {
    try {
      const { data: prod } = await supabase
        .from("degustacao_produtos")
        .select("descricao, produto_id")
        .eq("id", id)
        .single();
      if (prod) {
        produtoDesc = prod.descricao;
        produtoId = prod.produto_id;
      }
    } catch (e) {
      // Ignora erro de busca prévia
    }
  }

  const { error } = await supabase.from("degustacao_produtos").delete().eq("id", id);
  if (error) {
    console.error("Erro ao remover produto da degustação:", error);
    throw error;
  }

  if (justificativa?.trim()) {
    try {
      const { data: degustacao } = await supabase
        .from("degustacoes")
        .select("status, nome")
        .eq("id", degustacaoId)
        .single();

      await supabase.from("degustacoes_historico").insert({
        degustacao_id: degustacaoId,
        status_anterior: degustacao?.status || "Concluída",
        status_novo: degustacao?.status || "Concluída",
        acao: "Remoção de Produto",
        observacao: `Produto removido: ${produtoDesc}`,
        dados_novos: {
          degustacao_nome: degustacao?.nome || "Degustação",
          produto_id: produtoId,
          produto_descricao: produtoDesc,
          justificativa: justificativa.trim(),
        },
        changed_by_name: "Master",
      });
    } catch (e) {
      console.warn("Auditoria de justificativa manual:", e);
    }
  }
}

// ========================================================
// HISTÓRICO DE AUDITORIA
// ========================================================

/**
 * Lista o histórico de auditoria de uma degustação (ou original se já foi recriada).
 */
export async function listDegustacaoHistorico(
  degustacaoId: string,
): Promise<DegustacaoHistorico[]> {
  const { data, error } = await supabase
    .from("degustacoes_historico")
    .select("*")
    .eq("degustacao_id", degustacaoId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erro ao listar histórico de degustação:", error);
    throw error;
  }

  return data ?? [];
}

// ========================================================
// MATERIAIS DE APOIO, IMPRESSÃO E DECORAÇÃO (ANEXOS)
// ========================================================

export interface AnexoDegustacao {
  id?: string;
  path: string;
  nome: string;
  tipo: string;
  tamanho: number;
  bucket?: string;
  criado_em?: string;
}

export const DEGUSTACOES_STORAGE_BUCKET = "campanha-materiais";
export const DEGUSTACOES_FALLBACK_BUCKET = "degustacao-materiais";
export const DEGUSTACOES_FILE_ACCEPT = "image/jpeg,image/jpg,image/png,application/pdf";
export const DEGUSTACOES_MAX_FILE_SIZE = 20 * 1024 * 1024; // 20 MB

export function isDegustacaoImage(tipo: string): boolean {
  return tipo.startsWith("image/");
}

export function parseDegustacaoAnexos(
  degustacao: { anexos?: unknown } | null | undefined,
): AnexoDegustacao[] {
  if (!degustacao?.anexos) return [];
  if (Array.isArray(degustacao.anexos)) {
    return degustacao.anexos as AnexoDegustacao[];
  }
  return [];
}

/**
 * Faz o upload de um arquivo de material de degustação (PDF, JPG, PNG).
 * Salva no bucket de materiais sob a pasta organizada 'degustacoes/{degustacaoId}/...'.
 */
export async function uploadDegustacaoArquivo(
  degustacaoId: string,
  file: File,
): Promise<AnexoDegustacao> {
  if (!["image/jpeg", "image/png", "application/pdf"].includes(file.type)) {
    throw new Error(`Formato não suportado para "${file.name}". Utilize PDF, JPG ou PNG.`);
  }

  if (file.size > DEGUSTACOES_MAX_FILE_SIZE) {
    throw new Error(`O arquivo "${file.name}" excede o tamanho máximo permitido de 20 MB.`);
  }

  const ext = file.name.split(".").pop() || "bin";
  const path = `degustacoes/${degustacaoId}/${crypto.randomUUID()}.${ext}`;

  // Salva no bucket de materiais configurado na aplicação
  let bucketUsed = DEGUSTACOES_STORAGE_BUCKET;
  let { error } = await supabase.storage.from(bucketUsed).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
    contentType: file.type,
  });

  // Fallback caso seja utilizado o bucket dedicado
  if (
    error &&
    (error.message?.toLowerCase().includes("bucket") || (error as any).statusCode === 404)
  ) {
    bucketUsed = DEGUSTACOES_FALLBACK_BUCKET;
    const fallbackPath = `${degustacaoId}/${crypto.randomUUID()}.${ext}`;
    const fallbackUpload = await supabase.storage.from(bucketUsed).upload(fallbackPath, file, {
      cacheControl: "3600",
      upsert: false,
      contentType: file.type,
    });
    if (fallbackUpload.error) {
      throw fallbackUpload.error;
    }
    return {
      path: fallbackPath,
      nome: file.name,
      tipo: file.type,
      tamanho: file.size,
      bucket: bucketUsed,
      criado_em: new Date().toISOString(),
    };
  }

  if (error) {
    throw error;
  }

  return {
    path,
    nome: file.name,
    tipo: file.type,
    tamanho: file.size,
    bucket: bucketUsed,
    criado_em: new Date().toISOString(),
  };
}

/**
 * Remove um anexo do Supabase Storage.
 */
export async function removeDegustacaoArquivo(anexo: AnexoDegustacao): Promise<void> {
  const bucket = anexo.bucket || DEGUSTACOES_STORAGE_BUCKET;
  const { error } = await supabase.storage.from(bucket).remove([anexo.path]);
  if (error) {
    // Tenta fallback caso tenha sido armazenado no outro bucket
    await supabase.storage.from(DEGUSTACOES_FALLBACK_BUCKET).remove([anexo.path]);
  }
}

/**
 * Gera URL para visualização/download de um anexo de degustação.
 */
export async function getDegustacaoArquivoUrl(anexo: AnexoDegustacao): Promise<string> {
  const bucket = anexo.bucket || DEGUSTACOES_STORAGE_BUCKET;

  // Tenta URL assinada
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(anexo.path, 3600);
  if (!error && data?.signedUrl) {
    return data.signedUrl;
  }

  // Fallback para URL pública
  const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(anexo.path);
  if (publicData?.publicUrl) {
    return publicData.publicUrl;
  }

  // Fallback secundário no bucket alternativo
  const { data: fallbackPub } = supabase.storage
    .from(DEGUSTACOES_FALLBACK_BUCKET)
    .getPublicUrl(anexo.path);
  if (fallbackPub?.publicUrl) {
    return fallbackPub.publicUrl;
  }

  throw new Error("Não foi possível gerar link de acesso ao arquivo.");
}

/**
 * Atualiza atomicamente a lista de anexos no registro de uma degustação.
 */
export async function updateDegustacaoAnexos(
  degustacaoId: string,
  anexos: AnexoDegustacao[],
): Promise<Degustacao> {
  const { data, error } = await supabase
    .from("degustacoes")
    .update({ anexos: anexos as unknown as NonNullable<Json> })
    .eq("id", degustacaoId)
    .select()
    .single();

  if (error) {
    console.error("Erro ao atualizar anexos da degustação:", error);
    throw error;
  }

  return data;
}
