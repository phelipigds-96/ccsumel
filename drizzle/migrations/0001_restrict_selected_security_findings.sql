CREATE OR REPLACE FUNCTION public.admin_create_user(
  p_name text,
  p_username text,
  p_password text,
  p_status text DEFAULT 'ativo'::text,
  p_notes text DEFAULT ''::text,
  p_permissions jsonb DEFAULT '[]'::jsonb,
  p_is_admin boolean DEFAULT false,
  p_read_only boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth', 'extensions'
AS $function$
DECLARE
  v_user_id uuid;
  v_email text;
  v_encrypted_pw text;
  v_clean_username text;
  v_clean_name text;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem cadastrar usuários.';
  END IF;

  v_clean_name := trim(p_name);
  v_clean_username := lower(trim(p_username));

  IF v_clean_name IS NULL OR length(v_clean_name) = 0 THEN
    RAISE EXCEPTION 'Informe o nome do usuário.';
  END IF;
  IF v_clean_username IS NULL OR length(v_clean_username) = 0 THEN
    RAISE EXCEPTION 'Informe o nome de usuário (login).';
  END IF;
  IF p_password IS NULL OR length(p_password) < 6 THEN
    RAISE EXCEPTION 'A senha deve ter ao menos 6 caracteres.';
  END IF;

  v_email := v_clean_username || '@sumel.local';

  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(username) = v_clean_username) THEN
    RAISE EXCEPTION 'Já existe um usuário com esse login.';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Já existe um usuário com esse email de autenticação.';
  END IF;

  v_user_id := gen_random_uuid();
  v_encrypted_pw := extensions.crypt(p_password, extensions.gen_salt('bf', 10));

  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, is_super_admin, created_at, updated_at
  ) VALUES (
    v_user_id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated',
    v_email, v_encrypted_pw, now(), '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('name', v_clean_name, 'username', v_clean_username), false, now(), now()
  );

  INSERT INTO auth.identities (
    id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at
  ) VALUES (
    v_user_id::text, v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_email),
    'email', v_email, now(), now(), now()
  );

  INSERT INTO public.profiles (
    id, name, username, status, notes, permissions, read_only, created_at, updated_at
  ) VALUES (
    v_user_id, v_clean_name, v_clean_username, coalesce(p_status, 'ativo'),
    coalesce(trim(p_notes), ''), coalesce(p_permissions, '[]'::jsonb),
    coalesce(p_read_only, false), now(), now()
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, CASE WHEN p_is_admin THEN 'admin'::public.app_role ELSE 'user'::public.app_role END);

  RETURN jsonb_build_object('ok', true, 'id', v_user_id);
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.admin_create_user(text, text, text, text, text, jsonb, boolean, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_user(text, text, text, text, text, jsonb, boolean, boolean) TO authenticated, service_role;

DROP POLICY app_settings_select ON public.app_settings;
CREATE POLICY app_settings_select ON public.app_settings FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY campanhas_select ON public.campanhas;
CREATE POLICY campanhas_select ON public.campanhas FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY degustacao_produtos_select_global ON public.degustacao_produtos;
CREATE POLICY degustacao_produtos_select_global ON public.degustacao_produtos FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY degustacoes_select_global ON public.degustacoes;
CREATE POLICY degustacoes_select_global ON public.degustacoes FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY degustacoes_historico_select_global ON public.degustacoes_historico;
CREATE POLICY degustacoes_historico_select_global ON public.degustacoes_historico FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY falta_status_regras_select ON public.falta_status_regras;
CREATE POLICY falta_status_regras_select ON public.falta_status_regras FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY fornecedores_select ON public.fornecedores;
CREATE POLICY fornecedores_select ON public.fornecedores FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY ofertas_select ON public.ofertas;
CREATE POLICY ofertas_select ON public.ofertas FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY importacoes_select ON public.produto_importacoes;
CREATE POLICY importacoes_select ON public.produto_importacoes FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produtos_select ON public.produtos;
CREATE POLICY produtos_select ON public.produtos FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produto_bloqueios_select ON public.produto_bloqueios;
CREATE POLICY produto_bloqueios_select ON public.produto_bloqueios FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produto_bloqueios_historico_select ON public.produto_bloqueios_historico;
CREATE POLICY produto_bloqueios_historico_select ON public.produto_bloqueios_historico FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produtos_em_falta_select ON public.produtos_em_falta;
CREATE POLICY produtos_em_falta_select ON public.produtos_em_falta FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produtos_em_falta_insert ON public.produtos_em_falta;
CREATE POLICY produtos_em_falta_insert ON public.produtos_em_falta FOR INSERT TO authenticated WITH CHECK (
  reported_by_user_id = (select auth.uid())
  AND status = 'Pendente'::public.falta_status
  AND btrim(reported_by_name) <> ''
  AND managed_by IS NULL
  AND managed_at IS NULL
  AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produtos_em_falta_historico_select ON public.produtos_em_falta_historico;
CREATE POLICY produtos_em_falta_historico_select ON public.produtos_em_falta_historico FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY produtos_em_falta_historico_insert ON public.produtos_em_falta_historico;
CREATE POLICY produtos_em_falta_historico_insert ON public.produtos_em_falta_historico FOR INSERT TO authenticated WITH CHECK (
  changed_by = (select auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.produtos_em_falta AS falta
    WHERE falta.id = falta_id
      AND (
        falta.reported_by_user_id = (select auth.uid())
        OR public.has_role((select auth.uid()), 'admin'::public.app_role)
      )
  )
  AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);

DROP POLICY "Qualquer usuário autenticado pode ler oportunidades" ON public.oportunidades;
CREATE POLICY "Qualquer usuário autenticado pode ler oportunidades" ON public.oportunidades FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);
DROP POLICY "Qualquer usuário autenticado pode inserir oportunidades" ON public.oportunidades;
CREATE POLICY "Qualquer usuário autenticado pode inserir oportunidades" ON public.oportunidades FOR INSERT TO authenticated WITH CHECK (public.can_write());
DROP POLICY "Qualquer usuário autenticado pode atualizar oportunidades" ON public.oportunidades;
CREATE POLICY "Qualquer usuário autenticado pode atualizar oportunidades" ON public.oportunidades FOR UPDATE TO authenticated USING (public.can_write()) WITH CHECK (public.can_write());
DROP POLICY "Qualquer usuário autenticado pode deletar oportunidades" ON public.oportunidades;
CREATE POLICY "Qualquer usuário autenticado pode deletar oportunidades" ON public.oportunidades FOR DELETE TO authenticated USING (public.can_write());

ALTER TABLE public.cartaz_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY cartaz_templates_select ON public.cartaz_templates FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);
CREATE POLICY cartaz_templates_insert ON public.cartaz_templates FOR INSERT TO authenticated WITH CHECK (public.can_write());
CREATE POLICY cartaz_templates_update ON public.cartaz_templates FOR UPDATE TO authenticated USING (public.can_write()) WITH CHECK (public.can_write());
CREATE POLICY cartaz_templates_delete ON public.cartaz_templates FOR DELETE TO authenticated USING (public.can_write());

DROP POLICY campanha_materiais_read ON storage.objects;
CREATE POLICY campanha_materiais_read ON storage.objects FOR SELECT TO authenticated USING (
  bucket_id = 'campanha-materiais'
  AND EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = (select auth.uid()) AND profiles.status = 'ativo')
);
DROP POLICY campanha_materiais_insert ON storage.objects;
CREATE POLICY campanha_materiais_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'campanha-materiais' AND (select auth.uid()) IS NOT NULL AND public.can_write()
);
DROP POLICY campanha_materiais_update ON storage.objects;
CREATE POLICY campanha_materiais_update ON storage.objects FOR UPDATE TO authenticated USING (
  bucket_id = 'campanha-materiais' AND (select auth.uid()) IS NOT NULL AND public.can_write()
) WITH CHECK (
  bucket_id = 'campanha-materiais' AND (select auth.uid()) IS NOT NULL AND public.can_write()
);
DROP POLICY campanha_materiais_delete ON storage.objects;
CREATE POLICY campanha_materiais_delete ON storage.objects FOR DELETE TO authenticated USING (
  bucket_id = 'campanha-materiais' AND (select auth.uid()) IS NOT NULL AND public.can_write()
);