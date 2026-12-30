-- Amplía la retención del encuadre Yastás de 7 a 30 días.
-- Con 7 días, un reporte de hace más de una semana se cargaba y se borraba en el acto.
CREATE OR REPLACE FUNCTION public.purgar_yastas_antiguos()
RETURNS trigger AS $$
BEGIN
  DELETE FROM public.yastas_movimientos_portal WHERE fecha < CURRENT_DATE - INTERVAL '30 days';
  DELETE FROM public.yastas_import_jobs WHERE fecha < CURRENT_DATE - INTERVAL '30 days';
  DELETE FROM public.yastas_encuadre_ajustes WHERE fecha < CURRENT_DATE - INTERVAL '30 days';
  DELETE FROM public.caja_pin_fallidos WHERE fecha < CURRENT_DATE - INTERVAL '30 days';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
