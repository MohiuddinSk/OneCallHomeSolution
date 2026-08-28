ALTER TABLE public.whatsapp_logs ADD COLUMN provider_request_id varchar(255);
CREATE INDEX whatsapp_logs_provider_request_id_idx ON public.whatsapp_logs(provider_request_id);
ALTER TABLE public.whatsapp_logs DROP CONSTRAINT whatsapp_logs_status_check;
ALTER TABLE public.whatsapp_logs ADD CONSTRAINT whatsapp_logs_status_check CHECK (status IN ('PENDING','SENT','DELIVERED','READ','FAILED'));
