-- Adiciona o campo status_recebimento ('recebido' | 'recusado') na tabela recebimentos_nf
ALTER TABLE public.recebimentos_nf
  ADD COLUMN IF NOT EXISTS status_recebimento text NOT NULL DEFAULT 'recebido'
  CHECK (status_recebimento IN ('recebido', 'recusado'));
