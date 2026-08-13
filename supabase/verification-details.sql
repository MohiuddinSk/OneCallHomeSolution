-- Additional read-only detail for the Phase 2 production verification.
select jsonb_build_object(
  'tables', (
    select jsonb_agg(table_name order by table_name)
    from information_schema.tables
    where table_schema = 'public'
      and table_name in (
        'admins', 'service_categories', 'services', 'bookings',
        'booking_negotiations', 'booking_alternative_slots',
        'worker_applications', 'sms_logs', 'booking_order_counters'
      )
  ),
  'foreign_keys', (
    select jsonb_agg(conname order by conname)
    from pg_constraint
    where connamespace = 'public'::regnamespace and contype = 'f'
  ),
  'required_indexes', (
    select jsonb_agg(indexname order by indexname)
    from pg_indexes
    where schemaname = 'public'
      and indexname in (
        'services_category_id_idx', 'services_active_idx',
        'bookings_order_id_key', 'bookings_customer_phone_idx',
        'bookings_booking_status_idx', 'bookings_requested_date_idx',
        'bookings_confirmed_date_idx', 'bookings_service_id_idx',
        'booking_negotiations_booking_id_idx',
        'booking_alternative_slots_booking_id_idx', 'sms_logs_booking_id_idx',
        'sms_logs_message_type_idx', 'sms_logs_created_at_idx'
      )
  ),
  'order_counter_table_exists', (
    select exists (
      select 1 from information_schema.tables
      where table_schema = 'public' and table_name = 'booking_order_counters'
    )
  ),
  'public_role_table_grants', (
    select count(*) from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated', 'PUBLIC')
  ),
  'rls_enabled_table_count', (
    select count(*) from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r' and relrowsecurity
  )
);
