-- Bulk-update starting_price for all 44 seeded services (matched by stable slug).
-- NULL starting_price means quote on inspection (packers-movers).

update public.services as s
set
  starting_price = p.starting_price,
  updated_at = now()
from (
  values
    ('house-cleaning', 999::numeric(12, 2)),
    ('deep-cleaning', 1999::numeric(12, 2)),
    ('bathroom-cleaning', 299::numeric(12, 2)),
    ('kitchen-cleaning', 499::numeric(12, 2)),
    ('sofa-cleaning', 499::numeric(12, 2)),
    ('mattress-cleaning', 249::numeric(12, 2)),
    ('carpet-cleaning', 499::numeric(12, 2)),
    ('water-tank-cleaning', 999::numeric(12, 2)),
    ('electrician-visit', 299::numeric(12, 2)),
    ('plumber-visit', 299::numeric(12, 2)),
    ('carpenter-visit', 299::numeric(12, 2)),
    ('painter', 499::numeric(12, 2)),
    ('handyman-services', 299::numeric(12, 2)),
    ('furniture-assembly', 299::numeric(12, 2)),
    ('ac-service-repair', 499::numeric(12, 2)),
    ('refrigerator-repair', 299::numeric(12, 2)),
    ('washing-machine-repair', 299::numeric(12, 2)),
    ('geyser-repair', 299::numeric(12, 2)),
    ('tv-repair', 299::numeric(12, 2)),
    ('water-purifier-service', 499::numeric(12, 2)),
    ('computer-laptop-repair', 299::numeric(12, 2)),
    ('mobile-repair', 249::numeric(12, 2)),
    ('maid-arrangement', 999::numeric(12, 2)),
    ('cook-home-chef', 999::numeric(12, 2)),
    ('babysitter-child-care', 499::numeric(12, 2)),
    ('elderly-care', 499::numeric(12, 2)),
    ('pet-care-dog-walking', 349::numeric(12, 2)),
    ('grocery-delivery', 99::numeric(12, 2)),
    ('medicine-delivery', 99::numeric(12, 2)),
    ('parcel-pickup-drop', 99::numeric(12, 2)),
    ('document-submission', 99::numeric(12, 2)),
    ('bill-payment-assistance', 99::numeric(12, 2)),
    ('cctv-installation-repair', 999::numeric(12, 2)),
    ('lock-key-service', 299::numeric(12, 2)),
    ('emergency-home-assistance', 299::numeric(12, 2)),
    ('gardening-plant-care', 499::numeric(12, 2)),
    ('pest-control', 999::numeric(12, 2)),
    ('packers-movers', null::numeric(12, 2)),
    ('driver-on-call', 499::numeric(12, 2)),
    ('airport-railway-pickup-drop', 999::numeric(12, 2)),
    ('bike-breakdown-assistance', 299::numeric(12, 2)),
    ('car-breakdown-assistance', 499::numeric(12, 2)),
    ('battery-jump-start', 299::numeric(12, 2)),
    ('tyre-puncture-assistance', 249::numeric(12, 2))
) as p(slug, starting_price)
where s.slug = p.slug;
