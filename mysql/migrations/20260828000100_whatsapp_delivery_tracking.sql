ALTER TABLE whatsapp_logs
  ADD COLUMN provider_request_id VARCHAR(255) NULL AFTER provider_message_id,
  ADD INDEX whatsapp_logs_provider_request_id_idx (provider_request_id);

ALTER TABLE whatsapp_logs DROP CHECK whatsapp_logs_status_check;
ALTER TABLE whatsapp_logs ADD CONSTRAINT whatsapp_logs_status_check CHECK (status IN ('PENDING','SENT','DELIVERED','READ','FAILED'));
