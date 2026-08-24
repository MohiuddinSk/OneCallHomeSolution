CREATE TABLE whatsapp_logs (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  booking_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  recipient_type VARCHAR(20) NOT NULL, recipient_phone VARCHAR(20) NOT NULL,
  message_type VARCHAR(64) NOT NULL, template_name VARCHAR(128) NOT NULL, event_key VARCHAR(128) NOT NULL,
  dedupe_key VARCHAR(255) NOT NULL, status VARCHAR(20) NOT NULL, provider_message_id VARCHAR(255) NULL,
  http_status INT NULL, error_code VARCHAR(100) NULL, error_message VARCHAR(500) NULL,
  attempt_count INT NOT NULL DEFAULT 0, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT whatsapp_logs_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT whatsapp_logs_dedupe_unique UNIQUE (dedupe_key),
  CONSTRAINT whatsapp_logs_recipient_check CHECK (recipient_type IN ('CUSTOMER','ADMIN')),
  CONSTRAINT whatsapp_logs_status_check CHECK (status IN ('PENDING','SENT','FAILED')),
  INDEX whatsapp_logs_booking_id_idx (booking_id), INDEX whatsapp_logs_message_type_idx (message_type), INDEX whatsapp_logs_status_idx (status), INDEX whatsapp_logs_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
