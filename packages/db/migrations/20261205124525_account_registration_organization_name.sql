ALTER TABLE "account" ADD COLUMN "registration_organization_name" text;
ALTER TABLE "account" ADD CONSTRAINT "account_registration_organization_name" CHECK (((registration_organization_name IS NULL) OR ((registration_kind = ANY (ARRAY['sending_church'::text, 'network'::text])) AND (length(btrim(registration_organization_name)) > 0) AND (length(registration_organization_name) <= 200))));
