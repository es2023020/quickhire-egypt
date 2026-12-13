-- Public-endpoint rate limiting. Counters live in Postgres so every serverless
-- instance sees the same numbers; a per-instance counter would reset on every
-- cold start and a script would slip straight through.
CREATE TABLE IF NOT EXISTS public.rate_limit_counters (
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_key, window_start)
);

CREATE INDEX IF NOT EXISTS rate_limit_counters_window_idx
  ON public.rate_limit_counters (window_start);

-- Service role only: no policies are granted, so anon and authenticated cannot
-- read or write these rows even though RLS is on.
ALTER TABLE public.rate_limit_counters ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.rate_limit_counters FROM anon, authenticated;

-- One atomic bump per check. Returns whether the caller is still inside its
-- limit and, when it is not, how many seconds until the window resets.
CREATE OR REPLACE FUNCTION public.bump_rate_limit(
  p_key text,
  p_window_seconds integer,
  p_limit integer
)
RETURNS TABLE (allowed boolean, hits integer, retry_after integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_window timestamptz := to_timestamp(floor(extract(epoch FROM now()) / p_window_seconds) * p_window_seconds);
  v_hits integer;
BEGIN
  INSERT INTO public.rate_limit_counters (bucket_key, window_start, hits)
  VALUES (p_key, v_window, 1)
  ON CONFLICT (bucket_key, window_start)
  DO UPDATE SET hits = public.rate_limit_counters.hits + 1
  RETURNING public.rate_limit_counters.hits INTO v_hits;

  RETURN QUERY
    SELECT v_hits <= p_limit,
           v_hits,
           GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_window + make_interval(secs => p_window_seconds) - now())))::integer);
END;
$$;

REVOKE ALL ON FUNCTION public.bump_rate_limit(text, integer, integer) FROM anon, authenticated;

-- Housekeeping: counters older than a day can never matter to a window.
CREATE OR REPLACE FUNCTION public.prune_rate_limit_counters()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM public.rate_limit_counters WHERE window_start < now() - interval '1 day';
$$;

REVOKE ALL ON FUNCTION public.prune_rate_limit_counters() FROM anon, authenticated;
