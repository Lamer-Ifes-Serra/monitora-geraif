DO $migration$
DECLARE definition text;
BEGIN
  definition := pg_get_functiondef('public.quality_gaps_outliers(timestamptz,timestamptz)'::regprocedure);
  IF position('LIMIT 12' IN definition) = 0 THEN
    RAISE EXCEPTION 'Expected gap list limit not found';
  END IF;
  definition := replace(definition, 'LIMIT 12', '');
  EXECUTE definition;
END
$migration$;