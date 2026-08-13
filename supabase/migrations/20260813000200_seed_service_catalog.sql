-- Idempotent catalog seed. NULL starting_price means "configure in admin".

insert into public.service_categories (name, slug, description) values
  ('Home Cleaning', 'home-cleaning', 'Professional cleaning for every part of the home.'),
  ('Repair & Maintenance', 'repair-maintenance', 'Trusted repair, maintenance, and handyman assistance.'),
  ('Home Appliance Services', 'home-appliance-services', 'Repair and maintenance for home appliances and devices.'),
  ('Home Support', 'home-support', 'Reliable in-home care and household support.'),
  ('Delivery & Assistance', 'delivery-assistance', 'Everyday delivery and local assistance services.'),
  ('Safety & Security', 'safety-security', 'Home security and emergency assistance.'),
  ('Outdoor Services', 'outdoor-services', 'Outdoor care, movement, and transport support.'),
  ('Vehicle Assistance', 'vehicle-assistance', 'Practical roadside assistance for bikes and cars.')
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  updated_at = now();

insert into public.services (category_id, name, slug, description, starting_price)
select categories.id, seeded.name, seeded.slug, seeded.description, null
from (
  values
    ('home-cleaning', 'House Cleaning', 'house-cleaning', 'General home cleaning service.'),
    ('home-cleaning', 'Deep Cleaning', 'deep-cleaning', 'Thorough deep cleaning for the home.'),
    ('home-cleaning', 'Bathroom Cleaning', 'bathroom-cleaning', 'Focused bathroom cleaning.'),
    ('home-cleaning', 'Kitchen Cleaning', 'kitchen-cleaning', 'Focused kitchen cleaning.'),
    ('home-cleaning', 'Sofa Cleaning', 'sofa-cleaning', 'Sofa cleaning service.'),
    ('home-cleaning', 'Mattress Cleaning', 'mattress-cleaning', 'Mattress cleaning service.'),
    ('home-cleaning', 'Carpet Cleaning', 'carpet-cleaning', 'Carpet cleaning service.'),
    ('home-cleaning', 'Water Tank Cleaning', 'water-tank-cleaning', 'Water tank cleaning service.'),
    ('repair-maintenance', 'Electrician Visit', 'electrician-visit', 'Electrical inspection and repair visit.'),
    ('repair-maintenance', 'Plumber Visit', 'plumber-visit', 'Plumbing inspection and repair visit.'),
    ('repair-maintenance', 'Carpenter Visit', 'carpenter-visit', 'Carpentry inspection and repair visit.'),
    ('repair-maintenance', 'Painter', 'painter', 'Painting service.'),
    ('repair-maintenance', 'Handyman Services', 'handyman-services', 'General handyman support.'),
    ('repair-maintenance', 'Furniture Assembly', 'furniture-assembly', 'Furniture assembly service.'),
    ('home-appliance-services', 'AC Service & Repair', 'ac-service-repair', 'Air-conditioner service and repair.'),
    ('home-appliance-services', 'Refrigerator Repair', 'refrigerator-repair', 'Refrigerator repair service.'),
    ('home-appliance-services', 'Washing Machine Repair', 'washing-machine-repair', 'Washing-machine repair service.'),
    ('home-appliance-services', 'Geyser Repair', 'geyser-repair', 'Geyser repair service.'),
    ('home-appliance-services', 'TV Repair', 'tv-repair', 'Television repair service.'),
    ('home-appliance-services', 'Water Purifier Service', 'water-purifier-service', 'Water purifier servicing.'),
    ('home-appliance-services', 'Computer / Laptop Repair', 'computer-laptop-repair', 'Computer and laptop repair service.'),
    ('home-appliance-services', 'Mobile Repair', 'mobile-repair', 'Mobile phone repair service.'),
    ('home-support', 'Maid Arrangement', 'maid-arrangement', 'Maid arrangement service.'),
    ('home-support', 'Cook / Home Chef', 'cook-home-chef', 'Cook or home-chef arrangement.'),
    ('home-support', 'Babysitter / Child Care', 'babysitter-child-care', 'Babysitter and child-care support.'),
    ('home-support', 'Elderly Care', 'elderly-care', 'Elderly-care support.'),
    ('home-support', 'Pet Care / Dog Walking', 'pet-care-dog-walking', 'Pet-care and dog-walking support.'),
    ('delivery-assistance', 'Grocery Delivery', 'grocery-delivery', 'Local grocery delivery.'),
    ('delivery-assistance', 'Medicine Delivery', 'medicine-delivery', 'Local medicine delivery.'),
    ('delivery-assistance', 'Parcel Pickup & Drop', 'parcel-pickup-drop', 'Parcel pickup and drop service.'),
    ('delivery-assistance', 'Document Submission', 'document-submission', 'Document submission assistance.'),
    ('delivery-assistance', 'Bill Payment Assistance', 'bill-payment-assistance', 'Bill payment assistance.'),
    ('safety-security', 'CCTV Installation & Repair', 'cctv-installation-repair', 'CCTV installation and repair.'),
    ('safety-security', 'Lock & Key Service', 'lock-key-service', 'Lock and key assistance.'),
    ('safety-security', 'Emergency Home Assistance', 'emergency-home-assistance', 'Emergency home assistance.'),
    ('outdoor-services', 'Gardening & Plant Care', 'gardening-plant-care', 'Gardening and plant-care service.'),
    ('outdoor-services', 'Pest Control', 'pest-control', 'Pest-control service.'),
    ('outdoor-services', 'Packers & Movers', 'packers-movers', 'Packing and moving support.'),
    ('outdoor-services', 'Driver on Call', 'driver-on-call', 'Driver-on-call service.'),
    ('outdoor-services', 'Airport / Railway Station Pickup & Drop', 'airport-railway-pickup-drop', 'Airport and railway pickup or drop.'),
    ('vehicle-assistance', 'Bike Breakdown Assistance', 'bike-breakdown-assistance', 'Bike roadside breakdown assistance.'),
    ('vehicle-assistance', 'Car Breakdown Assistance', 'car-breakdown-assistance', 'Car roadside breakdown assistance.'),
    ('vehicle-assistance', 'Battery Jump Start', 'battery-jump-start', 'Vehicle battery jump-start assistance.'),
    ('vehicle-assistance', 'Tyre Puncture Assistance', 'tyre-puncture-assistance', 'Tyre puncture assistance.')
) as seeded(category_slug, name, slug, description)
join public.service_categories as categories on categories.slug = seeded.category_slug
on conflict (slug) do update set
  category_id = excluded.category_id,
  name = excluded.name,
  description = excluded.description,
  updated_at = now();
