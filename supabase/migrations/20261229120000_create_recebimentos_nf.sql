-- ============================================================================
-- MIGRATION: Módulo Logística — Recebimentos de Notas Fiscais (CD, F1, F2, F3)
-- Integração com Google Agenda via Google Apps Script Webhook
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.recebimentos_nf (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade text NOT NULL CHECK (unidade IN ('CD', 'F1', 'F2', 'F3')),
  numero_nf text NOT NULL,
  fornecedor_id uuid REFERENCES public.fornecedores(id) ON DELETE SET NULL,
  fornecedor_nome text NOT NULL,
  quantidade_volumes integer NOT NULL DEFAULT 1 CHECK (quantidade_volumes > 0),
  data_recebimento date NOT NULL DEFAULT current_date,
  hora_inicio time NOT NULL,
  hora_fim time NOT NULL,
  tem_ocorrencia boolean NOT NULL DEFAULT false,
  ocorrencia_descricao text NOT NULL DEFAULT '',
  observacao text NOT NULL DEFAULT '',
  google_event_id text,
  google_sync_status text NOT NULL DEFAULT 'pendente'
    CHECK (google_sync_status IN ('pendente', 'sincronizado', 'erro', 'desativado')),
  google_sync_error text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_name text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS recebimentos_nf_unidade_data_idx
  ON public.recebimentos_nf (unidade, data_recebimento DESC, hora_inicio DESC);

CREATE INDEX IF NOT EXISTS recebimentos_nf_numero_nf_idx
  ON public.recebimentos_nf (numero_nf);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recebimentos_nf TO authenticated;
GRANT ALL ON public.recebimentos_nf TO service_role;

ALTER TABLE public.recebimentos_nf ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS recebimentos_nf_select ON public.recebimentos_nf;
CREATE POLICY recebimentos_nf_select ON public.recebimentos_nf
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  );

DROP POLICY IF EXISTS recebimentos_nf_insert ON public.recebimentos_nf;
CREATE POLICY recebimentos_nf_insert ON public.recebimentos_nf
  FOR INSERT TO authenticated
  WITH CHECK (
    public.can_write()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  );

DROP POLICY IF EXISTS recebimentos_nf_update ON public.recebimentos_nf;
CREATE POLICY recebimentos_nf_update ON public.recebimentos_nf
  FOR UPDATE TO authenticated
  USING (
    public.can_write()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  )
  WITH CHECK (
    public.can_write()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  );

DROP POLICY IF EXISTS recebimentos_nf_delete ON public.recebimentos_nf;
CREATE POLICY recebimentos_nf_delete ON public.recebimentos_nf
  FOR DELETE TO authenticated
  USING (
    public.can_write()
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  );

DROP TRIGGER IF EXISTS recebimentos_nf_set_updated_at ON public.recebimentos_nf;
CREATE TRIGGER recebimentos_nf_set_updated_at
  BEFORE UPDATE ON public.recebimentos_nf
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Configuração da URL do Google Apps Script (editável por admin na própria tela de Logística)
INSERT INTO public.app_settings (key, value)
VALUES ('google_calendar_webhook', '{"url": "", "secret": ""}'::jsonb)
ON CONFLICT (key) DO NOTHING;
