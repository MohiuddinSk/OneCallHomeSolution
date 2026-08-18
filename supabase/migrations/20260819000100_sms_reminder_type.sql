alter table public.sms_logs
  drop constraint if exists sms_logs_message_type_check;

alter table public.sms_logs
  add constraint sms_logs_message_type_check
  check (message_type in ('BOOKING_RECEIVED', 'COUNTER_OFFER', 'ALTERNATIVE_SLOT', 'CONFIRMATION', 'REJECTION', 'REMINDER'));
