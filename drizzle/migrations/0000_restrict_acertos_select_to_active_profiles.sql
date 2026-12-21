DROP POLICY acertos_select ON public.acertos;

CREATE POLICY acertos_select ON public.acertos
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE profiles.id = (select auth.uid())
        AND profiles.status = 'ativo'
    )
  );