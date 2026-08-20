-- One Call Home Solution MySQL schema. Run manually against an empty MySQL 8+
-- database; it intentionally does not import Supabase data or Storage objects.
-- All DATETIME(3) values are UTC. Application connections set time_zone to +00:00.

CREATE TABLE admins (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  email VARCHAR(254) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'ADMIN',
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  last_login_at DATETIME(3) NULL,
  CONSTRAINT admins_email_unique UNIQUE (email),
  CONSTRAINT admins_role_check CHECK (role IN ('ADMIN', 'SUPER_ADMIN'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE service_categories (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  description TEXT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT service_categories_slug_unique UNIQUE (slug),
  CONSTRAINT service_categories_name_check CHECK (CHAR_LENGTH(TRIM(name)) > 0),
  CONSTRAINT service_categories_slug_check CHECK (slug REGEXP '^[a-z0-9]+(-[a-z0-9]+)*$')
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE services (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  category_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  description TEXT NULL,
  starting_price DECIMAL(12,2) NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT services_slug_unique UNIQUE (slug),
  CONSTRAINT services_category_fk FOREIGN KEY (category_id) REFERENCES service_categories(id) ON DELETE RESTRICT,
  CONSTRAINT services_name_check CHECK (CHAR_LENGTH(TRIM(name)) > 0),
  CONSTRAINT services_price_check CHECK (starting_price IS NULL OR starting_price >= 0),
  INDEX services_category_id_idx (category_id), INDEX services_active_idx (active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE booking_order_counters (
  booking_date DATE PRIMARY KEY,
  last_sequence INT NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  CONSTRAINT booking_order_counters_sequence_check CHECK (last_sequence > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE bookings (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
  order_id VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  customer_name VARCHAR(120) NOT NULL, customer_phone VARCHAR(20) NOT NULL, customer_email VARCHAR(254) NULL, address TEXT NOT NULL,
  service_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  original_price DECIMAL(12,2) NULL, customer_offer DECIMAL(12,2) NULL, accepted_price DECIMAL(12,2) NULL, counter_price DECIMAL(12,2) NULL,
  requested_date DATE NOT NULL, requested_time TIME NOT NULL, confirmed_date DATE NULL, confirmed_time TIME NULL,
  booking_status VARCHAR(24) NOT NULL DEFAULT 'PENDING', negotiation_status VARCHAR(24) NOT NULL DEFAULT 'NOT_REQUESTED', payment_status VARCHAR(16) NOT NULL DEFAULT 'UNPAID',
  customer_notes TEXT NULL, admin_notes TEXT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), confirmed_at DATETIME(3) NULL,
  payment_method VARCHAR(8) NOT NULL DEFAULT 'cash', payment_screenshot_path TEXT NULL, payment_verification_status VARCHAR(24) NOT NULL DEFAULT 'not_required', payment_verified_at DATETIME(3) NULL,
  payment_verified_by CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NULL,
  CONSTRAINT bookings_order_id_unique UNIQUE (order_id),
  CONSTRAINT bookings_service_fk FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE RESTRICT,
  CONSTRAINT bookings_verified_by_fk FOREIGN KEY (payment_verified_by) REFERENCES admins(id),
  CONSTRAINT bookings_price_check CHECK ((original_price IS NULL OR original_price >= 0) AND (customer_offer IS NULL OR customer_offer >= 0) AND (accepted_price IS NULL OR accepted_price >= 0) AND (counter_price IS NULL OR counter_price >= 0)),
  CONSTRAINT bookings_status_check CHECK (booking_status IN ('PENDING','NEGOTIATING','AWAITING_CUSTOMER','CONFIRMED','COMPLETED','REJECTED','CANCELLED')),
  CONSTRAINT bookings_negotiation_check CHECK (negotiation_status IN ('NOT_REQUESTED','CUSTOMER_OFFERED','ADMIN_COUNTERED','ACCEPTED','REJECTED')),
  CONSTRAINT bookings_payment_check CHECK (payment_status IN ('UNPAID','PENDING','PAID','REFUNDED','FAILED')),
  CONSTRAINT bookings_method_check CHECK (payment_method IN ('cash','upi')),
  CONSTRAINT bookings_verification_check CHECK (payment_verification_status IN ('not_required','pending_verification','verified','rejected')),
  CONSTRAINT bookings_confirmed_details_check CHECK (booking_status NOT IN ('CONFIRMED','COMPLETED') OR (accepted_price IS NOT NULL AND confirmed_date IS NOT NULL AND confirmed_time IS NOT NULL AND confirmed_at IS NOT NULL)),
  INDEX bookings_customer_phone_idx (customer_phone), INDEX bookings_booking_status_idx (booking_status), INDEX bookings_requested_date_idx (requested_date), INDEX bookings_confirmed_date_idx (confirmed_date), INDEX bookings_service_id_idx (service_id), INDEX bookings_confirmed_slot_idx (booking_status, confirmed_date, confirmed_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE booking_negotiations (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, booking_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  actor VARCHAR(16) NOT NULL, offered_price DECIMAL(12,2) NOT NULL, message TEXT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  CONSTRAINT booking_negotiations_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT booking_negotiations_actor_check CHECK (actor IN ('CUSTOMER','ADMIN')), CONSTRAINT booking_negotiations_price_check CHECK (offered_price >= 0), INDEX booking_negotiations_booking_id_idx (booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE booking_alternative_slots (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, booking_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  date DATE NOT NULL, start_time TIME NOT NULL, end_time TIME NOT NULL, status VARCHAR(16) NOT NULL DEFAULT 'PROPOSED', created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), selected_at DATETIME(3) NULL,
  CONSTRAINT booking_slots_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
  CONSTRAINT booking_slots_status_check CHECK (status IN ('PROPOSED','SELECTED','REJECTED','EXPIRED')), CONSTRAINT booking_slots_time_check CHECK (end_time > start_time), CONSTRAINT booking_slots_selected_check CHECK (status <> 'SELECTED' OR selected_at IS NOT NULL), INDEX booking_alternative_slots_booking_id_idx (booking_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE worker_applications (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(254) NULL, address TEXT NULL, skills TEXT NOT NULL, experience TEXT NULL, notes TEXT NULL, status VARCHAR(16) NOT NULL DEFAULT 'PENDING', created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3), CONSTRAINT worker_status_check CHECK (status IN ('PENDING','APPROVED','REJECTED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sms_logs (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, booking_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, phone VARCHAR(20) NOT NULL, message_type VARCHAR(24) NOT NULL, provider_status VARCHAR(255) NULL, provider_message_id VARCHAR(255) NULL, success BOOLEAN NOT NULL DEFAULT FALSE, error_message TEXT NULL, attempt_number INT NOT NULL DEFAULT 1, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), CONSTRAINT sms_logs_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE, CONSTRAINT sms_logs_unique UNIQUE (booking_id, message_type, attempt_number), CONSTRAINT sms_logs_type_check CHECK (message_type IN ('BOOKING_RECEIVED','COUNTER_OFFER','ALTERNATIVE_SLOT','CONFIRMATION','REJECTION','REMINDER')), CONSTRAINT sms_logs_attempt_check CHECK (attempt_number > 0), INDEX sms_logs_booking_id_idx (booking_id), INDEX sms_logs_message_type_idx (message_type), INDEX sms_logs_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_sessions (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, admin_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), last_seen_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), expires_at DATETIME(3) NOT NULL, absolute_expires_at DATETIME(3) NOT NULL, revoked_at DATETIME(3) NULL, CONSTRAINT admin_sessions_admin_fk FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE, CONSTRAINT admin_sessions_token_unique UNIQUE (token_hash), CONSTRAINT admin_sessions_expiry_check CHECK (expires_at <= absolute_expires_at), INDEX admin_sessions_active_token_idx (token_hash, revoked_at, expires_at), INDEX admin_sessions_admin_id_idx (admin_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE email_logs (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, booking_id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL, email_type VARCHAR(24) NOT NULL, recipient VARCHAR(254) NOT NULL, provider_status VARCHAR(255) NULL, provider_message_id VARCHAR(255) NULL, success BOOLEAN NOT NULL DEFAULT FALSE, error_message TEXT NULL, attempt_number INT NOT NULL DEFAULT 1, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), CONSTRAINT email_logs_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE, CONSTRAINT email_logs_unique UNIQUE (booking_id, email_type, attempt_number), CONSTRAINT email_logs_type_check CHECK (email_type IN ('NEW_BOOKING','BOOKING_CONFIRMED','COUNTER_OFFER','BOOKING_REJECTED','ALTERNATIVE_SLOTS')), CONSTRAINT email_logs_attempt_check CHECK (attempt_number > 0), INDEX email_logs_booking_id_idx (booking_id), INDEX email_logs_email_type_idx (email_type), INDEX email_logs_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contact_messages (
  id CHAR(36) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY, name VARCHAR(120) NOT NULL, phone VARCHAR(20) NOT NULL, email VARCHAR(254) NULL, message TEXT NOT NULL, email_sent BOOLEAN NOT NULL DEFAULT FALSE, created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), INDEX contact_messages_created_at_idx (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
