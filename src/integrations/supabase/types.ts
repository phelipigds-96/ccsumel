export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      acertos: {
        Row: {
          baixado: boolean
          baixado_em: string | null
          created_at: string
          oferta_id: string
          quantidade_vendida: number
          registrado_em: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          baixado?: boolean
          baixado_em?: string | null
          created_at?: string
          oferta_id: string
          quantidade_vendida?: number
          registrado_em?: string
          updated_at?: string
        }
        Update: {
          baixado?: boolean
          baixado_em?: string | null
          created_at?: string
          oferta_id?: string
          quantidade_vendida?: number
          registrado_em?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "acertos_oferta_id_fkey"
            columns: ["oferta_id"]
            isOneToOne: true
            referencedRelation: "ofertas"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      campanhas: {
        Row: {
          checklist: Json | null
          clube_sumel: boolean
          created_at: string
          data_final: string | null
          data_inicial: string | null
          descricao: string
          filiais: NonNullable<Json>
          id: string
          materiais: NonNullable<Json>
          nome: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          checklist?: Json | null
          clube_sumel?: boolean
          created_at?: string
          data_final?: string | null
          data_inicial?: string | null
          descricao?: string
          filiais?: NonNullable<Json>
          id?: string
          materiais?: NonNullable<Json>
          nome: string
          status?: string
          updated_at?: string
        }
        Update: {
          checklist?: Json | null
          clube_sumel?: boolean
          created_at?: string
          data_final?: string | null
          data_inicial?: string | null
          descricao?: string
          filiais?: NonNullable<Json>
          id?: string
          materiais?: NonNullable<Json>
          nome?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      cartaz_templates: {
        Row: {
          bg_url: string | null
          config: NonNullable<Json>
          created_at: string
          id: string
          nome: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bg_url?: string | null
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          nome: string
          updated_at?: string
        }
        Update: {
          bg_url?: string | null
          config?: NonNullable<Json>
          created_at?: string
          id?: string
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      degustacao_produtos: {
        Row: {
          codigo: string | null
          created_at: string
          degustacao_id: string
          descricao: string
          faturamento_total: number
          gtin: string | null
          id: string
          observacoes: string
          oferta_id: string | null
          preco_base: number
          preco_praticado: number
          produto_id: string | null
          quantidade_vendida: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo?: string | null
          created_at?: string
          degustacao_id: string
          descricao: string
          faturamento_total?: number
          gtin?: string | null
          id?: string
          observacoes?: string
          oferta_id?: string | null
          preco_base?: number
          preco_praticado?: number
          produto_id?: string | null
          quantidade_vendida?: number
          updated_at?: string
        }
        Update: {
          codigo?: string | null
          created_at?: string
          degustacao_id?: string
          descricao?: string
          faturamento_total?: number
          gtin?: string | null
          id?: string
          observacoes?: string
          oferta_id?: string | null
          preco_base?: number
          preco_praticado?: number
          produto_id?: string | null
          quantidade_vendida?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "degustacao_produtos_degustacao_id_fkey"
            columns: ["degustacao_id"]
            isOneToOne: false
            referencedRelation: "degustacoes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "degustacao_produtos_oferta_id_fkey"
            columns: ["oferta_id"]
            isOneToOne: false
            referencedRelation: "ofertas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "degustacao_produtos_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      degustacoes: {
        Row: {
          anexos: NonNullable<Json>
          campanha_id: string | null
          campanha_nome: string | null
          created_at: string
          data: string
          faturamento_total_calculado: number
          fornecedor_id: string
          fornecedor_nome: string
          horario_fim: string | null
          horario_inicio: string | null
          id: string
          justificativa_alteracao: string
          loja: string
          nome: string
          observacoes: string
          observacoes_resultados: string
          quantidade_total_vendida: number
          responsavel_id: string | null
          responsavel_nome: string
          resultado_registrado_em: string | null
          resultado_registrado_por: string | null
          resultado_registrado_por_nome: string | null
          status: Database["public"]["Enums"]["degustacao_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          anexos?: NonNullable<Json>
          campanha_id?: string | null
          campanha_nome?: string | null
          created_at?: string
          data: string
          faturamento_total_calculado?: number
          fornecedor_id: string
          fornecedor_nome: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          justificativa_alteracao?: string
          loja: string
          nome: string
          observacoes?: string
          observacoes_resultados?: string
          quantidade_total_vendida?: number
          responsavel_id?: string | null
          responsavel_nome: string
          resultado_registrado_em?: string | null
          resultado_registrado_por?: string | null
          resultado_registrado_por_nome?: string | null
          status?: Database["public"]["Enums"]["degustacao_status"]
          updated_at?: string
        }
        Update: {
          anexos?: NonNullable<Json>
          campanha_id?: string | null
          campanha_nome?: string | null
          created_at?: string
          data?: string
          faturamento_total_calculado?: number
          fornecedor_id?: string
          fornecedor_nome?: string
          horario_fim?: string | null
          horario_inicio?: string | null
          id?: string
          justificativa_alteracao?: string
          loja?: string
          nome?: string
          observacoes?: string
          observacoes_resultados?: string
          quantidade_total_vendida?: number
          responsavel_id?: string | null
          responsavel_nome?: string
          resultado_registrado_em?: string | null
          resultado_registrado_por?: string | null
          resultado_registrado_por_nome?: string | null
          status?: Database["public"]["Enums"]["degustacao_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "degustacoes_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "degustacoes_fornecedor_id_fkey"
            columns: ["fornecedor_id"]
            isOneToOne: false
            referencedRelation: "fornecedores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "degustacoes_responsavel_id_fkey"
            columns: ["responsavel_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "degustacoes_resultado_registrado_por_fkey"
            columns: ["resultado_registrado_por"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      degustacoes_historico: {
        Row: {
          acao: string
          changed_by: string | null
          changed_by_name: string
          created_at: string
          dados_anteriores: Json | null
          dados_novos: Json | null
          degustacao_id: string
          id: string
          observacao: string
          status_anterior:
            | Database["public"]["Enums"]["degustacao_status"]
            | null
          status_novo: Database["public"]["Enums"]["degustacao_status"]
        }
        ComputedFields: never
        Insert: {
          acao: string
          changed_by?: string | null
          changed_by_name: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          degustacao_id: string
          id?: string
          observacao?: string
          status_anterior?:
            | Database["public"]["Enums"]["degustacao_status"]
            | null
          status_novo: Database["public"]["Enums"]["degustacao_status"]
        }
        Update: {
          acao?: string
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          dados_anteriores?: Json | null
          dados_novos?: Json | null
          degustacao_id?: string
          id?: string
          observacao?: string
          status_anterior?:
            | Database["public"]["Enums"]["degustacao_status"]
            | null
          status_novo?: Database["public"]["Enums"]["degustacao_status"]
        }
        Relationships: [
          {
            foreignKeyName: "degustacoes_historico_degustacao_id_fkey"
            columns: ["degustacao_id"]
            isOneToOne: false
            referencedRelation: "degustacoes"
            referencedColumns: ["id"]
          },
        ]
      }
      falta_status_regras: {
        Row: {
          bloqueia_novo_lancamento: boolean
          bloqueio_permanente: boolean
          created_at: string
          status: Database["public"]["Enums"]["falta_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bloqueia_novo_lancamento?: boolean
          bloqueio_permanente?: boolean
          created_at?: string
          status: Database["public"]["Enums"]["falta_status"]
          updated_at?: string
        }
        Update: {
          bloqueia_novo_lancamento?: boolean
          bloqueio_permanente?: boolean
          created_at?: string
          status?: Database["public"]["Enums"]["falta_status"]
          updated_at?: string
        }
        Relationships: []
      }
      fornecedores: {
        Row: {
          ativo: boolean
          codigo_interno: string
          created_at: string
          id: string
          nome: string
          observacoes: string
          razao_social: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo_interno?: string
          created_at?: string
          id?: string
          nome: string
          observacoes?: string
          razao_social?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo_interno?: string
          created_at?: string
          id?: string
          nome?: string
          observacoes?: string
          razao_social?: string
          updated_at?: string
        }
        Relationships: []
      }
      fracionamento_produtos: {
        Row: {
          codigo_balanca: string
          created_at: string
          descricao: string
          id: string
          is_balanca: boolean | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo_balanca: string
          created_at?: string
          descricao: string
          id?: string
          is_balanca?: boolean | null
          updated_at?: string
        }
        Update: {
          codigo_balanca?: string
          created_at?: string
          descricao?: string
          id?: string
          is_balanca?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      ofertas: {
        Row: {
          campanha_id: string
          categoria: string
          clube_sumel: boolean
          codigo: string
          corredor: string
          created_at: string
          custo: number
          data_final: string | null
          data_inicial: string | null
          descricao: string
          estoque: number
          filiais: NonNullable<Json>
          fornecedor: string
          gtin: string
          gtins_cresce_vendas: string
          id: string
          margem: number
          preco_normal: number
          preco_promocional: number
          quantidade_minima: number
          sellout_fornecedor: string
          sellout_obs: string
          sellout_tem_verba: boolean
          sellout_valor: number
          status: string
          tipo_promocao: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          campanha_id: string
          categoria?: string
          clube_sumel?: boolean
          codigo?: string
          corredor?: string
          created_at?: string
          custo?: number
          data_final?: string | null
          data_inicial?: string | null
          descricao?: string
          estoque?: number
          filiais?: NonNullable<Json>
          fornecedor?: string
          gtin?: string
          gtins_cresce_vendas?: string
          id?: string
          margem?: number
          preco_normal?: number
          preco_promocional?: number
          quantidade_minima?: number
          sellout_fornecedor?: string
          sellout_obs?: string
          sellout_tem_verba?: boolean
          sellout_valor?: number
          status?: string
          tipo_promocao?: string
          updated_at?: string
        }
        Update: {
          campanha_id?: string
          categoria?: string
          clube_sumel?: boolean
          codigo?: string
          corredor?: string
          created_at?: string
          custo?: number
          data_final?: string | null
          data_inicial?: string | null
          descricao?: string
          estoque?: number
          filiais?: NonNullable<Json>
          fornecedor?: string
          gtin?: string
          gtins_cresce_vendas?: string
          id?: string
          margem?: number
          preco_normal?: number
          preco_promocional?: number
          quantidade_minima?: number
          sellout_fornecedor?: string
          sellout_obs?: string
          sellout_tem_verba?: boolean
          sellout_valor?: number
          status?: string
          tipo_promocao?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ofertas_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
        ]
      }
      oportunidades: {
        Row: {
          campanha_id: string | null
          codigo_interno: string | null
          created_at: string | null
          custo: number | null
          data_coleta: string
          data_utilizacao: string | null
          descricao: string
          gtin: string | null
          id: string
          loja: string
          lote: string | null
          motivo: Database["public"]["Enums"]["oportunidade_motivo"]
          observacoes: string | null
          preco_venda: number | null
          prioridade: Database["public"]["Enums"]["oportunidade_prioridade"]
          produto_id: string | null
          quantidade_aproximada: number | null
          status: Database["public"]["Enums"]["oportunidade_status"]
          updated_at: string | null
          validade: string | null
        }
        ComputedFields: never
        Insert: {
          campanha_id?: string | null
          codigo_interno?: string | null
          created_at?: string | null
          custo?: number | null
          data_coleta?: string
          data_utilizacao?: string | null
          descricao: string
          gtin?: string | null
          id?: string
          loja: string
          lote?: string | null
          motivo?: Database["public"]["Enums"]["oportunidade_motivo"]
          observacoes?: string | null
          preco_venda?: number | null
          prioridade?: Database["public"]["Enums"]["oportunidade_prioridade"]
          produto_id?: string | null
          quantidade_aproximada?: number | null
          status?: Database["public"]["Enums"]["oportunidade_status"]
          updated_at?: string | null
          validade?: string | null
        }
        Update: {
          campanha_id?: string | null
          codigo_interno?: string | null
          created_at?: string | null
          custo?: number | null
          data_coleta?: string
          data_utilizacao?: string | null
          descricao?: string
          gtin?: string | null
          id?: string
          loja?: string
          lote?: string | null
          motivo?: Database["public"]["Enums"]["oportunidade_motivo"]
          observacoes?: string | null
          preco_venda?: number | null
          prioridade?: Database["public"]["Enums"]["oportunidade_prioridade"]
          produto_id?: string | null
          quantidade_aproximada?: number | null
          status?: Database["public"]["Enums"]["oportunidade_status"]
          updated_at?: string | null
          validade?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "oportunidades_campanha_id_fkey"
            columns: ["campanha_id"]
            isOneToOne: false
            referencedRelation: "campanhas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "oportunidades_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      preferencias_colunas: {
        Row: {
          colunas: NonNullable<Json>
          created_at: string
          id: string
          tabela: string
          updated_at: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          colunas?: NonNullable<Json>
          created_at?: string
          id?: string
          tabela: string
          updated_at?: string
          usuario_id: string
        }
        Update: {
          colunas?: NonNullable<Json>
          created_at?: string
          id?: string
          tabela?: string
          updated_at?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "preferencias_colunas_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_bloqueios: {
        Row: {
          ativo: boolean
          created_at: string
          falta_id: string | null
          id: string
          motivo: string
          permanente: boolean
          product_id: string
          status: Database["public"]["Enums"]["falta_status"]
          store_id: string
          tratado_em: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          created_at?: string
          falta_id?: string | null
          id?: string
          motivo?: string
          permanente?: boolean
          product_id: string
          status: Database["public"]["Enums"]["falta_status"]
          store_id: string
          tratado_em?: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          falta_id?: string | null
          id?: string
          motivo?: string
          permanente?: boolean
          product_id?: string
          status?: Database["public"]["Enums"]["falta_status"]
          store_id?: string
          tratado_em?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produto_bloqueios_falta_id_fkey"
            columns: ["falta_id"]
            isOneToOne: false
            referencedRelation: "produtos_em_falta"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "produto_bloqueios_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produto_bloqueios_historico: {
        Row: {
          ativo_anterior: boolean | null
          ativo_novo: boolean | null
          changed_by: string | null
          changed_by_name: string
          created_at: string
          id: string
          motivo: string
          product_id: string
          status_anterior: Database["public"]["Enums"]["falta_status"] | null
          status_novo: Database["public"]["Enums"]["falta_status"] | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          ativo_anterior?: boolean | null
          ativo_novo?: boolean | null
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          id?: string
          motivo?: string
          product_id: string
          status_anterior?: Database["public"]["Enums"]["falta_status"] | null
          status_novo?: Database["public"]["Enums"]["falta_status"] | null
          store_id: string
        }
        Update: {
          ativo_anterior?: boolean | null
          ativo_novo?: boolean | null
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          id?: string
          motivo?: string
          product_id?: string
          status_anterior?: Database["public"]["Enums"]["falta_status"] | null
          status_novo?: Database["public"]["Enums"]["falta_status"] | null
          store_id?: string
        }
        Relationships: []
      }
      produto_importacoes: {
        Row: {
          arquivo: string | null
          atualizados: number
          created_at: string
          duracao_ms: number
          erros: number
          id: string
          novos: number
          processados: number
          sem_barras: number
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo?: string | null
          atualizados?: number
          created_at?: string
          duracao_ms?: number
          erros?: number
          id?: string
          novos?: number
          processados?: number
          sem_barras?: number
          usuario?: string | null
        }
        Update: {
          arquivo?: string | null
          atualizados?: number
          created_at?: string
          duracao_ms?: number
          erros?: number
          id?: string
          novos?: number
          processados?: number
          sem_barras?: number
          usuario?: string | null
        }
        Relationships: []
      }
      produtos: {
        Row: {
          ativo: boolean
          codigo: string | null
          created_at: string
          custo: number
          descricao: string
          fornecedor: string
          gtin: string | null
          id: string
          preco_venda: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          custo?: number
          descricao: string
          fornecedor?: string
          gtin?: string | null
          id?: string
          preco_venda?: number
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          codigo?: string | null
          created_at?: string
          custo?: number
          descricao?: string
          fornecedor?: string
          gtin?: string | null
          id?: string
          preco_venda?: number
          updated_at?: string
        }
        Relationships: []
      }
      produtos_em_falta: {
        Row: {
          ciente_at: string | null
          ciente_by: string | null
          ciente_by_name: string
          created_at: string
          id: string
          managed_at: string | null
          managed_by: string | null
          management_observation: string
          observation: string
          pedido_realizado_em: string | null
          product_id: string
          reported_at: string
          reported_by_name: string
          reported_by_user_id: string | null
          reported_by_username: string
          retorno_em: string | null
          status: Database["public"]["Enums"]["falta_status"]
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ciente_at?: string | null
          ciente_by?: string | null
          ciente_by_name?: string
          created_at?: string
          id?: string
          managed_at?: string | null
          managed_by?: string | null
          management_observation?: string
          observation?: string
          pedido_realizado_em?: string | null
          product_id: string
          reported_at?: string
          reported_by_name: string
          reported_by_user_id?: string | null
          reported_by_username?: string
          retorno_em?: string | null
          status?: Database["public"]["Enums"]["falta_status"]
          store_id: string
          updated_at?: string
        }
        Update: {
          ciente_at?: string | null
          ciente_by?: string | null
          ciente_by_name?: string
          created_at?: string
          id?: string
          managed_at?: string | null
          managed_by?: string | null
          management_observation?: string
          observation?: string
          pedido_realizado_em?: string | null
          product_id?: string
          reported_at?: string
          reported_by_name?: string
          reported_by_user_id?: string | null
          reported_by_username?: string
          retorno_em?: string | null
          status?: Database["public"]["Enums"]["falta_status"]
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_em_falta_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos_em_falta_historico: {
        Row: {
          changed_by: string | null
          changed_by_name: string
          created_at: string
          falta_id: string
          id: string
          observation: string
          status_anterior: Database["public"]["Enums"]["falta_status"] | null
          status_novo: Database["public"]["Enums"]["falta_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          falta_id: string
          id?: string
          observation?: string
          status_anterior?: Database["public"]["Enums"]["falta_status"] | null
          status_novo: Database["public"]["Enums"]["falta_status"]
        }
        Update: {
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          falta_id?: string
          id?: string
          observation?: string
          status_anterior?: Database["public"]["Enums"]["falta_status"] | null
          status_novo?: Database["public"]["Enums"]["falta_status"]
        }
        Relationships: [
          {
            foreignKeyName: "produtos_em_falta_historico_falta_id_fkey"
            columns: ["falta_id"]
            isOneToOne: false
            referencedRelation: "produtos_em_falta"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string
          permissions: NonNullable<Json>
          read_only: boolean
          status: string
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          name?: string
          notes?: string
          permissions?: NonNullable<Json>
          read_only?: boolean
          status?: string
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string
          permissions?: NonNullable<Json>
          read_only?: boolean
          status?: string
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      solicitacoes_novos_produtos: {
        Row: {
          categoria: string
          created_at: string
          gramagem_volume: string
          gtin: string | null
          id: string
          managed_at: string | null
          managed_by: string | null
          management_observation: string | null
          marca: string
          motivo: string | null
          nome: string
          observacao: string | null
          product_id: string | null
          quantidade_solicitada: number
          reported_at: string
          reported_by_name: string
          reported_by_user_id: string | null
          status: string
          store_id: string
          updated_at: string
          urgencia: string
        }
        ComputedFields: never
        Insert: {
          categoria: string
          created_at?: string
          gramagem_volume: string
          gtin?: string | null
          id?: string
          managed_at?: string | null
          managed_by?: string | null
          management_observation?: string | null
          marca: string
          motivo?: string | null
          nome: string
          observacao?: string | null
          product_id?: string | null
          quantidade_solicitada?: number
          reported_at?: string
          reported_by_name?: string
          reported_by_user_id?: string | null
          status?: string
          store_id: string
          updated_at?: string
          urgencia?: string
        }
        Update: {
          categoria?: string
          created_at?: string
          gramagem_volume?: string
          gtin?: string | null
          id?: string
          managed_at?: string | null
          managed_by?: string | null
          management_observation?: string | null
          marca?: string
          motivo?: string | null
          nome?: string
          observacao?: string | null
          product_id?: string | null
          quantidade_solicitada?: number
          reported_at?: string
          reported_by_name?: string
          reported_by_user_id?: string | null
          status?: string
          store_id?: string
          updated_at?: string
          urgencia?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_novos_produtos_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitacoes_novos_produtos_historico: {
        Row: {
          changed_by: string | null
          changed_by_name: string
          created_at: string
          id: string
          observation: string | null
          solicitacao_id: string
          status_anterior: string | null
          status_novo: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          id?: string
          observation?: string | null
          solicitacao_id: string
          status_anterior?: string | null
          status_novo: string
        }
        Update: {
          changed_by?: string | null
          changed_by_name?: string
          created_at?: string
          id?: string
          observation?: string | null
          solicitacao_id?: string
          status_anterior?: string | null
          status_novo?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitacoes_novos_produtos_historico_solicitacao_id_fkey"
            columns: ["solicitacao_id"]
            isOneToOne: false
            referencedRelation: "solicitacoes_novos_produtos"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_create_user: {
        Args: {
          p_is_admin?: boolean
          p_name: string
          p_notes?: string
          p_password: string
          p_permissions?: Json
          p_read_only?: boolean
          p_status?: string
          p_username: string
        }
        Returns: Json
      }
      admin_delete_user: { Args: { p_id: string }; Returns: Json }
      admin_update_user: {
        Args: {
          p_id: string
          p_is_admin?: boolean
          p_name: string
          p_notes?: string
          p_password?: string
          p_permissions?: Json
          p_read_only?: boolean
          p_status?: string
          p_username: string
        }
        Returns: Json
      }
      can_write: { Args: Record<PropertyKey, never>; Returns: boolean }
      check_is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_master: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_read_only: { Args: { _user_id: string }; Returns: boolean }
      liberar_produto_bloqueado: {
        Args: { _bloqueio_id: string; _motivo?: string; _nome: string }
        Returns: undefined
      }
      marcar_retorno_ciente: {
        Args: { _falta_id: string; _nome: string }
        Returns: undefined
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
    }
    Enums: {
      app_role: "admin" | "user"
      degustacao_status:
        | "Programada"
        | "Ativa"
        | "Aguardando Resultados"
        | "Concluída"
        | "Cancelada"
      falta_status:
        | "Pendente"
        | "Em análise"
        | "Comprar"
        | "Pedido realizado"
        | "Aguardando recebimento"
        | "Estoque disponível / verificar loja"
        | "Falta no fornecedor"
        | "Produto descontinuado"
        | "Resolvido"
        | "Não é ruptura"
      oportunidade_motivo:
        | "Excesso de estoque físico"
        | "Baixo giro"
        | "Produto parado"
        | "Produto sazonal"
        | "Próximo da validade"
        | "Oportunidade comercial"
        | "Outros"
      oportunidade_prioridade: "Alta" | "Média" | "Baixa"
      oportunidade_status:
        | "Disponível"
        | "Reservada"
        | "Utilizada"
        | "Arquivada"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      degustacao_status: [
        "Programada",
        "Ativa",
        "Aguardando Resultados",
        "Concluída",
        "Cancelada",
      ],
      falta_status: [
        "Pendente",
        "Em análise",
        "Comprar",
        "Pedido realizado",
        "Aguardando recebimento",
        "Estoque disponível / verificar loja",
        "Falta no fornecedor",
        "Produto descontinuado",
        "Resolvido",
        "Não é ruptura",
      ],
      oportunidade_motivo: [
        "Excesso de estoque físico",
        "Baixo giro",
        "Produto parado",
        "Produto sazonal",
        "Próximo da validade",
        "Oportunidade comercial",
        "Outros",
      ],
      oportunidade_prioridade: ["Alta", "Média", "Baixa"],
      oportunidade_status: [
        "Disponível",
        "Reservada",
        "Utilizada",
        "Arquivada",
      ],
    },
  },
} as const
