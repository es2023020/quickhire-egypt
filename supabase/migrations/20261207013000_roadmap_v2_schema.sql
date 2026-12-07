-- QuickHire Egypt V2 Roadmap Schema Migration (Additive & Idempotent)

-- 1. Employers table
CREATE TABLE IF NOT EXISTS public.employers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  contact_email text,
  hr_phone text,
  auth_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.employers TO authenticated;
GRANT ALL ON public.employers TO service_role;
ALTER TABLE public.employers ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'employers' AND policyname = 'employers read own record') THEN
    CREATE POLICY "employers read own record" ON public.employers
      FOR SELECT TO authenticated
      USING (auth.uid() = auth_user_id OR (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'employers' AND policyname = 'admin manage employers') THEN
    CREATE POLICY "admin manage employers" ON public.employers
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
  END IF;
END $$;

-- Link offers -> employers
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS employer_id uuid REFERENCES public.employers(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_offers_employer_id ON public.offers(employer_id);

INSERT INTO public.employers (company_name, slug)
SELECT DISTINCT
  TRIM(company) AS company_name,
  LOWER(REGEXP_REPLACE(TRIM(company), '[^a-zA-Z0-9]+', '-', 'g')) AS slug
FROM public.offers
WHERE TRIM(company) <> ''
ON CONFLICT (company_name) DO NOTHING;

UPDATE public.offers o
SET employer_id = e.id
FROM public.employers e
WHERE o.employer_id IS NULL AND LOWER(TRIM(o.company)) = LOWER(TRIM(e.company_name));

-- 2. Waves table
CREATE TABLE IF NOT EXISTS public.waves (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wave_tag text NOT NULL UNIQUE,
  employer_id uuid REFERENCES public.employers(id) ON DELETE SET NULL,
  offer_id uuid REFERENCES public.offers(id) ON DELETE SET NULL,
  interview_date text,
  interview_time text,
  site_name text,
  address text,
  maps_link text,
  bus_point text,
  bus_time text,
  capacity int NOT NULL DEFAULT 30,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.waves TO authenticated;
GRANT ALL ON public.waves TO service_role;
ALTER TABLE public.waves ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'waves' AND policyname = 'admin manage waves') THEN
    CREATE POLICY "admin manage waves" ON public.waves
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'waves' AND policyname = 'employer read own waves') THEN
    CREATE POLICY "employer read own waves" ON public.waves
      FOR SELECT TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM public.employers e
          WHERE e.id = waves.employer_id AND e.auth_user_id = auth.uid()
        )
      );
  END IF;
END $$;

-- 3. Applications additions for Gate Pass, Check-in, and AI Reason
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS gate_pass_code text;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS candidate_confirmed_at timestamptz;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS checked_in_at timestamptz;
ALTER TABLE public.applications ADD COLUMN IF NOT EXISTS ai_reason text;

-- 4. Ambassadors & Referral Payouts tables
CREATE TABLE IF NOT EXISTS public.ambassadors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL UNIQUE,
  email text,
  referral_code text NOT NULL UNIQUE,
  payout_method text NOT NULL DEFAULT 'instapay',
  payout_account text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.ambassadors TO service_role;
ALTER TABLE public.ambassadors ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'ambassadors' AND policyname = 'admin manage ambassadors') THEN
    CREATE POLICY "admin manage ambassadors" ON public.ambassadors
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.referral_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ambassador_id uuid REFERENCES public.ambassadors(id) ON DELETE CASCADE,
  ambassador_code text NOT NULL,
  ambassador_name text NOT NULL,
  phone text NOT NULL,
  amount int NOT NULL,
  method text NOT NULL,
  wallet text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  transaction_ref text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.referral_payouts TO service_role;
ALTER TABLE public.referral_payouts ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'referral_payouts' AND policyname = 'admin manage referral_payouts') THEN
    CREATE POLICY "admin manage referral_payouts" ON public.referral_payouts
      FOR ALL TO authenticated
      USING ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin')
      WITH CHECK ((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin');
  END IF;
END $$;
