CREATE TABLE public.tenant_contact_email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 254),
  token_hash text NOT NULL UNIQUE,
  requested_by uuid NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  UNIQUE (tenant_id, email)
);

CREATE INDEX tenant_contact_email_verifications_sent_idx
  ON public.tenant_contact_email_verifications (tenant_id, sent_at);

GRANT ALL ON public.tenant_contact_email_verifications TO service_role;

ALTER TABLE public.tenant_contact_email_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "service role manages contact email verifications"
ON public.tenant_contact_email_verifications
FOR ALL TO service_role
USING (true) WITH CHECK (true);