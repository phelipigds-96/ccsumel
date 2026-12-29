-- Adiciona o campo opcional/informativo "Nome do conferente" na tabela recebimentos_nf
ALTER TABLE public.recebimentos_nf
  ADD COLUMN IF NOT EXISTS conferente_nome text NOT NULL DEFAULT '';
