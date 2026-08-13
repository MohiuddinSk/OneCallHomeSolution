-- Read-only audit queries for the Phase 2 schema. These do not modify data.
with expected_tables(table_name) as (
  values
    ('admins'),
    ('service_categories'),
    ('services'),
    ('bookings'),
    ('booking_negotiations'),
    ('booking_alternative_slots'),
    ('worker_applications'),
    ('sms_logs'),
    ('booking_order_counters')
), expected_indexes(index_name) as (
  values
    ('services_category_id_idx'),
    ('services_active_idx'),
    ('bookings_customer_phone_idx'),
    ('bookings_booking_status_idx'),
    ('bookings_requested_date_idx'),
    ('bookings_confirmed_date_idx'),
    ('bookings_service_id_idx'),
    ('booking_negotiations_booking_id_idx'),
    ('booking_alternative_slots_booking_id_idx'),
    ('sms_logs_booking_id_idx'),
    ('sms_logs_created_at_idx')
)
select
  (select count(*) from information_schema.tables as tables
    join expected_tables using (table_name) where table_schema = 'public') as expected_tables_found,
  (select count(*) from public.service_categories) as category_count,
  (select count(*) from public.services) as service_count,
  (select count(*) from pg_constraint
    where connamespace = 'public'::regnamespace and contype = 'f') as foreign_key_count,
  (select count(*) from pg_constraint
    where connamespace = 'public'::regnamespace and contype = 'c') as check_constraint_count,
  (select count(*) from pg_indexes as indexes
    join expected_indexes on indexes.indexname = expected_indexes.index_name
    where indexes.schemaname = 'public') as required_named_indexes_found,
  (select count(*) from pg_proc
    where oid = 'public.generate_booking_order_id()'::regprocedure) as order_id_function_exists,
  (select position('on conflict' in lower(pg_get_functiondef(
    'public.generate_booking_order_id()'::regprocedure))) > 0) as order_id_uses_atomic_upsert,
  (select count(*) from information_schema.role_table_grants
    where table_schema = 'public' and grantee in ('anon', 'authenticated')) as anon_authenticated_table_grants,
  (select has_function_privilege('anon', 'public.generate_booking_order_id()', 'execute')) as anon_can_execute_order_id_function,
  (select has_function_privilege('authenticated', 'public.generate_booking_order_id()', 'execute')) as authenticated_can_execute_order_id_function;
