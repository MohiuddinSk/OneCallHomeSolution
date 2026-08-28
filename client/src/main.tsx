import { type ChangeEvent, type FormEvent, type ReactNode, StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowRight, BadgeCheck, BriefcaseBusiness, Check, ChevronRight, Clock, Eye, Home as HomeIcon, Leaf, LockKeyhole, Mail, MapPin, Menu, MessageCircle, Phone, ShieldCheck, Sparkles, Upload, UserRound, Wrench, X } from 'lucide-react';
import { api, type AdminBooking, type AdminService, type Booking, type Service, type Worker } from './api.js';
import { normalizeIndianMobile, PUBLIC_BUSINESS_PHONE, PUBLIC_BUSINESS_PHONE_DISPLAY, validateStructuredAddress } from '@onecall/shared';
import './styles.css';

const today = new Date().toISOString().slice(0, 10);
const adminTimeSlots = [
  { value: '09:00', label: '9:00 AM – 12:00 PM' },
  { value: '12:00', label: '12:00 PM – 3:00 PM' },
  { value: '15:00', label: '3:00 PM – 6:00 PM' },
  { value: '18:00', label: '6:00 PM – 9:00 PM' }
];
function indiaNow() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts();
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? '';
  const hour = (get('hour') === '24' ? '00' : get('hour')).padStart(2, '0');
  const minute = get('minute').padStart(2, '0');
  return { date: `${get('year')}-${get('month')}-${get('day')}`, time: `${hour}:${minute}` };
}
function availableBookingSlots(requestedDate: string) {
  const now = indiaNow();
  if (!requestedDate || requestedDate > now.date) return adminTimeSlots;
  if (requestedDate < now.date) return [];
  return adminTimeSlots.filter((slot) => slot.value > now.time);
}
const PHONE = PUBLIC_BUSINESS_PHONE_DISPLAY;
const PHONE_ALT = '87882 50223';
const EMAIL = 'onecallhomeservices08@gmail.com';
const UPI_ID = '8788250223@ibl';
const clientApiBase = location.hostname === 'localhost' && location.port === '5173' ? 'http://localhost:3000' : '';
type Admin = { email: string; role: string };
type BookingTarget = { categoryId?: string; serviceId?: string };
type BookingReceipt = Awaited<ReturnType<typeof api.createBooking>>;
const categoryImages: Record<string, string> = {
  'Home Cleaning': '/services/home-cleaning.jpg',
  'Repair & Maintenance': '/services/repair-maintenance.jpg',
  'Home Appliance Services': '/services/home-appliance-services.jpg',
  'Home Support': '/services/home-support.jpg',
  'Delivery & Assistance': '/services/delivery-assistance.jpg',
  'Safety & Security': '/services/safety-security.jpg',
  'Outdoor Services': '/services/outdoor-services.jpg',
  'Vehicle Assistance': '/services/vehicle-assistance.jpg'
};

const categoryStyle = (name: string) => {
  const styles = [
    ['icon-green', 'accent-green', 'dot-green', HomeIcon], ['icon-blue', 'accent-blue', 'dot-blue', Wrench],
    ['icon-purple', 'accent-purple', 'dot-purple', Sparkles], ['icon-rose', 'accent-rose', 'dot-rose', UserRound],
    ['icon-orange', 'accent-orange', 'dot-orange', ArrowRight], ['icon-red', 'accent-red', 'dot-red', ShieldCheck]
  ] as const;
  const index = Math.abs([...name].reduce((total, char) => total + char.charCodeAt(0), 0)) % styles.length;
  return styles[index]!;
};
const pretty = (value: string) => value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());
const money = (value: string | null) => value === null ? 'Price on request' : `₹${Number(value).toLocaleString('en-IN')}`;
const atTime = (value: string) => new Date(`1970-01-01T${value}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const statusClass = (value: string) => `status-pill status-${value.toLowerCase().replaceAll('_', '-')}`;
function scrollTo(section: string) {
  const run = () => document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (location.hash.startsWith('#/contact') || location.hash.startsWith('#/privacy') || location.hash.startsWith('#/terms')) {
    addEventListener('hashchange', () => run(), { once: true });
    location.hash = '#/';
    return;
  }
  run();
}
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label>; }
function Notice({ children }: { children: ReactNode }) { return <p className="notice error">{children}</p>; }
function SuccessNotice({ children }: { children: ReactNode }) { return <p className="notice success">{children}</p>; }

function App() {
  const [adminRoute, setAdminRoute] = useState(location.hash.startsWith('#/admin'));
  const [contactRoute, setContactRoute] = useState(location.hash.startsWith('#/contact'));
  const [privacyRoute, setPrivacyRoute] = useState(location.hash.startsWith('#/privacy'));
  const [termsRoute, setTermsRoute] = useState(location.hash.startsWith('#/terms'));
  const [bookingOpen, setBookingOpen] = useState(new URLSearchParams(location.search).get('book') === '1' || location.hash === '#/booking');
  const [bookingTarget, setBookingTarget] = useState<BookingTarget>({});
  useEffect(() => {
    const change = () => {
      setAdminRoute(location.hash.startsWith('#/admin'));
      setContactRoute(location.hash.startsWith('#/contact'));
      setPrivacyRoute(location.hash.startsWith('#/privacy'));
      setTermsRoute(location.hash.startsWith('#/terms'));
      if (location.hash === '#/booking') setBookingOpen(true);
    };
    addEventListener('hashchange', change); return () => removeEventListener('hashchange', change);
  }, []);
  const openBooking = (target: BookingTarget = {}) => { setBookingTarget(target); setBookingOpen(true); };
  if (adminRoute) return <Admin />;
  const page = termsRoute ? <TermsPage /> : privacyRoute ? <PrivacyPage /> : contactRoute ? <ContactPage /> : <Home onBook={openBooking} />;
  return <><EmergencyBanner /><Header onBook={() => openBooking()} />{page}<Footer onBook={() => openBooking()} />{bookingOpen && <BookingModal initialCategoryId={bookingTarget.categoryId} initialServiceId={bookingTarget.serviceId} onClose={() => setBookingOpen(false)} />}</>;
}

function EmergencyBanner() { return <div className="emergency-banner"><Phone size={12} /> 24×7 emergency home assistance in Nashik · Call {PHONE} for urgent help</div>; }
function Brand({ light = false, logo = false }: { light?: boolean; logo?: boolean }) { return <a className="brand" href="#/" aria-label="One Call Home Solution home">{logo ? <img className="brand-logo" src="/logo.jpeg" alt="One Call Home Solution" /> : <span className="brand-icon">1</span>}<span className="brand-text"><span className="brand-top">One call</span><span className="brand-bottom" style={light ? { color: '#fff' } : undefined}>Home Solution</span></span></a>; }
function Header({ onBook }: { onBook: () => void }) {
  const [menu, setMenu] = useState(false);
  const link = (id: string) => () => { scrollTo(id); setMenu(false); };
  return <header className="site-header"><Brand logo /><nav aria-label="Main navigation"><button className="nav-link" onClick={link('services')}>Services</button><button className="nav-link" onClick={link('tracker')}>Track booking</button><button className="nav-link" onClick={link('how')}>How it works</button><button className="nav-link" onClick={link('workers')}>Join our team</button><a className="nav-link" href="#/contact">Contact</a></nav><div className="desktop-actions"><a className="phone-link" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={16} /> {PHONE}</a><button className="button small" onClick={onBook}>Book a service</button></div><button className="mobile-toggle" aria-label="Toggle menu" onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>{menu && <div className="mobile-menu"><button className="nav-link" onClick={link('services')}>Services</button><button className="nav-link" onClick={link('tracker')}>Track booking</button><button className="nav-link" onClick={link('how')}>How it works</button><button className="nav-link" onClick={link('workers')}>Join our team</button><a className="nav-link" href="#/contact" onClick={() => setMenu(false)}>Contact</a><button className="button" onClick={() => { setMenu(false); onBook(); }}>Book a service</button></div>}</header>;
}

function Home({ onBook }: { onBook: (target?: BookingTarget) => void }) {
  const [services, setServices] = useState<Service[]>([]);
  const [error, setError] = useState('');
  useEffect(() => { void api.listServices().then(setServices).catch((reason: Error) => setError(reason.message)); }, []);
  const groups = useMemo(() => Object.entries(services.reduce<Record<string, Service[]>>((all, service) => { (all[service.category.name] ??= []).push(service); return all; }, {})), [services]);
  return <main>
    <section className="hero-section"><div className="hero-orbs" /><div className="hero-grid"><div className="hero-text"><p className="hero-kicker"><span className="kicker-badge"><Sparkles size={13} /></span> Nashik’s trusted home-services team</p><h1>Your home,<br /><span className="hero-accent">handled</span> with one call.</h1><p className="hero-subtext">From repairs to care and urgent help, request a convenient time and follow every update with a private order ID.</p><div className="hero-actions"><button className="hero-cta" onClick={() => onBook()}><Sparkles size={18} /> Book help now <ArrowRight size={18} /></button><a className="hero-call" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={18} /> Call {PHONE}</a></div><div className="hero-trust"><span><ShieldCheck size={17} /> Clear, secure booking</span><span><BadgeCheck size={17} /> Local service coordination</span></div></div><QuickPick groups={groups} onBook={onBook} /></div></section>
    <section className="stats-section"><div className="stats-grid"><div className="stat"><strong>24×7</strong><span>Emergency assistance</span></div><div className="stat"><strong>8</strong><span>Service categories</span></div><div className="stat"><strong>Private</strong><span>Order tracking</span></div><div className="stat"><strong>One call</strong><span>For home support</span></div></div></section>
    <Tracker />
    <Services groups={groups} error={error} onBook={onBook} />
    <How />
    <WorkerInterest />
    <Contact onBook={onBook} />
  </main>;
}

function QuickPick({ groups, onBook }: { groups: [string, Service[]][]; onBook: (target?: BookingTarget) => void }) { const picks = groups.slice(0, 3); return <aside className="hero-quick-pick"><div className="quick-pick-frame" /><div className="quick-pick-card"><div className="quick-pick-header"><div><p className="quick-pick-kicker">Quick pick</p><h2 className="quick-pick-title">What do you need?</h2></div><span className="quick-pick-icon"><Wrench size={23} /></span></div><div className="quick-pick-list">{picks.length ? picks.map(([name, services]) => { const [icon] = categoryStyle(name); const Icon = icon === 'icon-green' ? HomeIcon : Wrench; const first = services[0]; return <button className="quick-pick-item" onClick={() => onBook(first ? { categoryId: first.category.id, serviceId: first.id } : undefined)} key={name}><span className={`quick-pick-item-icon ${icon}`}><Icon size={18} /></span><span className="quick-pick-item-text"><strong>{name}</strong><small>{services.length} services available</small></span><ChevronRight className="quick-pick-arrow" size={17} /></button>; }) : <p className="tracker-meta">Loading available services…</p>}</div><button className="quick-pick-all" onClick={() => scrollTo('services')}>See all services</button></div><div className="quick-pick-trust"><span className="check"><Check size={11} /></span><span><strong>Simple booking, real updates</strong><small>Track with your private order ID</small></span></div></aside>; }

function Tracker() {
  const [order, setOrder] = useState(() => new URLSearchParams(location.hash.split('?')[1] ?? '').get('orderId') ?? ''); const [phone, setPhone] = useState(''); const [booking, setBooking] = useState<Booking>(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [offer, setOffer] = useState(''); const [message, setMessage] = useState('');
  async function lookup(event?: FormEvent) { event?.preventDefault(); const canonicalPhone = normalizeIndianMobile(phone); if (!canonicalPhone) return setError('Enter a valid 10-digit Indian mobile number.'); setBusy(true); setError(''); try { setBooking(await api.trackBooking(order.trim().toUpperCase(), canonicalPhone)); setPhone(canonicalPhone); } catch (reason) { setBooking(undefined); setError(reason instanceof Error ? reason.message : 'Booking not found.'); } finally { setBusy(false); } }
  async function action(work: () => Promise<unknown>) { setBusy(true); setError(''); try { await work(); await lookup(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action failed.'); } finally { setBusy(false); } }
  return <section className="tracker-section" id="tracker"><div className="tracker-grid"><div className="tracker-left"><p className="eyebrow">Booking tracker</p><h2>Keep tabs on your home help.</h2><p className="tracker-desc">Enter the order ID from your booking confirmation and your phone number to view live booking, offer, appointment, and payment updates.</p><p className="tracker-note"><LockKeyhole size={15} /> Your booking is private to your order ID and phone.</p></div><div className="tracker-card"><form className="tracker-form" onSubmit={lookup}><Field label="Order ID"><input value={order} onChange={(e) => setOrder(e.target.value)} placeholder="OC-YYYYMMDD-0001" required /></Field><Field label="Phone number"><input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="10-digit mobile or +91 mobile" maxLength={20} required /></Field><button className="tracker-button" disabled={busy}>{busy ? 'Checking…' : <>Track <ArrowRight size={16} /></>}</button></form>{error && <p className="tracker-error">{error}</p>}{booking && <TrackerResult booking={booking} phone={phone} busy={busy} offer={offer} message={message} setOffer={setOffer} setMessage={setMessage} onAction={action} />}</div></div></section>;
}
function TrackerResult({ booking, phone, busy, offer, message, setOffer, setMessage, onAction }: { booking: Booking; phone: string; busy: boolean; offer: string; message: string; setOffer: (value: string) => void; setMessage: (value: string) => void; onAction: (work: () => Promise<unknown>) => void }) { const slots = booking.alternativeSlots.filter((slot) => slot.status === 'PROPOSED'); return <div className="tracker-result"><div className="status-top"><div><p className="eyebrow">{booking.category_name}</p><h3>{booking.service_name}</h3><p className="tracker-meta">Order ID: <strong>{booking.order_id}</strong></p></div><span className={statusClass(booking.booking_status)}>{pretty(booking.booking_status)}</span></div><div className="tracker-details"><div><span>Requested</span><strong>{booking.requested_date} · {atTime(booking.requested_time)}</strong></div><div><span>Price</span><strong>{booking.accepted_price ? money(booking.accepted_price) : booking.counter_price ? `Offer: ${money(booking.counter_price)}` : money(booking.original_price)}</strong></div><div><span>Payment</span><strong>{pretty(booking.payment_verification_status)}</strong></div></div>{['PENDING', 'NEGOTIATING'].includes(booking.booking_status) && <div className="customer-action"><h3>Make an offer</h3><div className="offer-row"><input type="number" min="0" value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="Your offered price (₹)" /><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Optional message" /><button className="button small" disabled={busy || !offer} onClick={() => onAction(() => api.negotiate(booking.order_id, { phone, offeredPrice: Number(offer), message: message || undefined }))}>Send offer</button></div></div>}{booking.booking_status === 'AWAITING_CUSTOMER' && booking.counter_price && <div className="customer-action"><h3>Respond to our offer of {money(booking.counter_price)}</h3><button className="button small" disabled={busy} onClick={() => onAction(() => api.counterResponse(booking.order_id, { phone, action: 'ACCEPT' }))}>Accept offer</button><button className="button ghost small" disabled={busy} onClick={() => onAction(() => api.counterResponse(booking.order_id, { phone, action: 'DECLINE' }))}>Decline offer</button></div>}{slots.length > 0 && <div className="customer-action"><h3>Alternative appointment slots</h3>{slots.map((slot) => <button className="slot" key={slot.id} disabled={busy} onClick={() => onAction(() => api.selectSlot(booking.order_id, { phone, slotId: slot.id }))}>{slot.date} · {atTime(slot.start_time)}–{atTime(slot.end_time)} <span>Select</span></button>)}</div>}</div>; }

function Services({ groups, error, onBook }: { groups: [string, Service[]][]; error: string; onBook: (target?: BookingTarget) => void }) { const [category, setCategory] = useState('All'); const [all, setAll] = useState(false); const visibleGroups = (category === 'All' ? groups : groups.filter(([name]) => name === category)).slice(0, all ? undefined : 4); return <section className="services-section" id="services"><div className="services-header"><div><p className="eyebrow">Our service catalog</p><h2>One trusted solution for every home need.</h2><p className="services-desc">Browse active services, see starting prices when set, and choose the help you need. Final availability is confirmed by our team.</p></div><div className="category-tabs"><button className={`tab ${category === 'All' ? 'active' : ''}`} onClick={() => setCategory('All')}>All services</button>{groups.map(([name]) => <button className={`tab ${category === name ? 'active' : ''}`} key={name} onClick={() => { setCategory(name); setAll(true); }}>{name}</button>)}</div></div>{error && <Notice>We couldn’t load services right now. Please refresh and try again.</Notice>}{!error && groups.length === 0 && <p className="loading">Loading services…</p>}<div className="service-cards-grid">{visibleGroups.map(([name, serviceList]) => <ServiceCategory key={name} name={name} services={serviceList} onBook={onBook} />)}</div>{category === 'All' && groups.length > 4 && <div className="show-all-wrap"><button className="show-all" onClick={() => setAll(!all)}>{all ? 'Show fewer categories' : `Show all ${groups.length} categories`}</button></div>}</section>; }
function ServiceCategory({ name, services, onBook }: { name: string; services: Service[]; onBook: (target?: BookingTarget) => void }) { const [open, setOpen] = useState(false); const [icon, accent, dot] = categoryStyle(name); const Icon = icon === 'icon-green' ? HomeIcon : icon === 'icon-blue' ? Wrench : icon === 'icon-purple' ? Sparkles : icon === 'icon-rose' ? UserRound : icon === 'icon-orange' ? Leaf : ShieldCheck; const shown = open ? services : services.slice(0, 3); const categoryId = services[0]?.category.id; return <article className="home-service-card"><div className="service-card-image"><img src={categoryImages[name]} alt={`${name} services`} /><span className="service-card-chip">{services.length} services</span></div><div className="service-card-head"><span className={`service-card-icon ${icon}`}><Icon size={23} /></span><span className={`service-card-chip-rate ${accent}`}>{services[0]?.startingPrice ? `from ${money(services[0].startingPrice)}` : 'Get a quote'}</span></div><h3>{name}</h3><p className="service-card-eyebrow">Professional local coordination</p><div className="service-list">{shown.map((service) => <button className="service-item" onClick={() => onBook({ categoryId: service.category.id, serviceId: service.id })} key={service.id}><span className={`service-dot ${dot}`} /><span className="service-name">{service.name}</span><span className="service-price">{money(service.startingPrice)}</span></button>)}</div>{services.length > 3 && <button className="service-expand" onClick={() => setOpen(!open)}>{open ? 'Show less' : `View ${services.length - 3} more`}</button>}<button className="service-book" onClick={() => categoryId && onBook({ categoryId })}>Book this category <ArrowRight size={15} /></button></article>; }
function How() { const steps = [[HomeIcon, 'Choose a service', 'Browse active services and select the type of help your home needs.'], [Clock, 'Request a time', 'Share your preferred date, time, address, and helpful notes.'], [BadgeCheck, 'Track your update', 'Our team reviews your request and you follow it privately with your order ID.']]; return <section className="how-section" id="how"><div className="how-header"><p className="eyebrow">How it works</p><h2>Simple from request to service.</h2></div><div className="how-steps">{steps.map(([Icon, title, text], index) => { const StepIcon = Icon as typeof HomeIcon; return <article className="how-step" key={title as string}><b>0{index + 1}</b><StepIcon size={27} /><h3>{title as string}</h3><p>{text as string}</p></article>; })}</div></section>; }
function WorkerInterest() {
  const [sent, setSent] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [form, setForm] = useState({ name: '', phone: '', area: '', skills: '' });
  async function submit(event: FormEvent) { event.preventDefault(); if (!form.name.trim() || !form.phone.trim() || !form.area.trim() || !form.skills.trim()) return setError('Please complete all required details.'); const canonicalPhone = normalizeIndianMobile(form.phone); if (!canonicalPhone) return setError('Enter a valid 10-digit Indian mobile number.'); setBusy(true); setError(''); try { await api.submitWorkerInterest({ name: form.name, phone: canonicalPhone, address: form.area, skills: form.skills }); setSent(true); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not send your interest. Please try again.'); } finally { setBusy(false); } }
  return <section className="worker-section" id="workers"><div className="worker-grid"><div className="worker-left"><p className="eyebrow worker-kicker">Work with us</p><h2>Use your skills to help local homes.</h2><p className="worker-desc">Are you a trusted cleaner, technician, driver, or care professional in Nashik? Tell us about your experience.</p><ul className="worker-benefits"><li><span className="check"><Check size={11} /></span> Flexible local opportunities</li><li><span className="check"><Check size={11} /></span> A simple way to share your skills</li><li><span className="check"><Check size={11} /></span> Our team will review your interest</li></ul></div><div className="worker-card">{sent ? <div className="worker-success"><span className="check"><Check size={24} /></span><h3>Thanks for your interest.</h3><p>Your details were sent to our team for review.</p></div> : <form onSubmit={submit} noValidate><div className="worker-form-header"><span className="worker-form-icon"><BriefcaseBusiness size={20} /></span><div><h3>Join our local network</h3><p>Share a few details and our team can discuss next steps.</p></div></div><div className="worker-fields"><Field label="Your name *"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></Field><Field label="Phone number *"><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit mobile or +91 mobile" maxLength={20} required /></Field><Field label="Area *"><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} required /></Field><Field label="Primary skills *"><input value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} required /></Field></div>{error && <p className="booking-error">{error}</p>}<button className="worker-submit" disabled={busy}><BriefcaseBusiness size={17} /> {busy ? 'Sending…' : 'Send my interest'}</button></form>}</div></div></section>;
}
function Contact({ onBook }: { onBook: () => void }) { return <section className="contact-section"><div className="contact-wrap"><div><p className="contact-kicker">Need help today?</p><h2>We’re one call away.</h2></div><div className="contact-actions"><a className="contact-phone" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={18} /> Call {PHONE}</a><a className="contact-email" href={`mailto:${EMAIL}`}><MapPin size={18} /> Email the team</a><button className="button" onClick={onBook}>Request booking</button></div></div></section>; }
function Footer({ onBook }: { onBook: () => void }) { return <footer className="site-footer"><div className="footer-wrap"><div><Brand light /><p className="footer-tagline">One trusted solution for all your home needs, serving Nashik and nearby areas.</p></div><div className="footer-links"><button onClick={() => scrollTo('services')}>Services</button><button onClick={() => scrollTo('tracker')}>Track booking</button><button onClick={() => scrollTo('how')}>How it works</button><button onClick={() => scrollTo('workers')}>Join our team</button><a href={`tel:${PUBLIC_BUSINESS_PHONE}`}>{PHONE}</a><a href={`mailto:${EMAIL}`}>{EMAIL}</a><a href="#/admin">Admin sign in</a><button onClick={onBook}>Book a service</button></div></div><nav className="footer-legal" aria-label="Legal"><a href="#/contact">Contact Us</a><a href="#/privacy">Privacy Policy</a><a href="#/terms">Terms & Conditions</a></nav><div className="footer-copyright">© {new Date().getFullYear()} One Call Home Solution Services · Nashik, Maharashtra</div></footer>; }

function ContactPage() {
  const [form, setForm] = useState({ name: '', phone: '', email: '', message: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) return setError('Please enter your name, mobile number, and message.');
    const canonicalPhone = normalizeIndianMobile(form.phone);
    if (!canonicalPhone) return setError('Enter a valid 10-digit Indian mobile number.');
    setBusy(true); setError('');
    try {
      await api.submitContact({ name: form.name.trim(), phone: canonicalPhone, email: form.email.trim() || undefined, message: form.message.trim() });
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not send your message. Please call us.');
    } finally {
      setBusy(false);
    }
  }
  return <main className="contact-page">
    <section className="contact-page-grid">
      <div className="contact-page-intro">
        <p className="eyebrow">Contact us</p>
        <h1>One Call Home Solution</h1>
        <p className="contact-page-lead">Serving Nashik and nearby areas. Call, email, or send a message and our team will help you with home services.</p>
        <div className="contact-page-details">
          <a className="contact-phone" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={18} /> {PHONE}</a>
          <a className="contact-phone" href="tel:+918788250223"><Phone size={18} /> {PHONE_ALT}</a>
          <a className="contact-email" href={`mailto:${EMAIL}`}><Mail size={18} /> {EMAIL}</a>
          <p className="contact-hours"><Clock size={16} /> Support hours: 9:00 AM – 9:00 PM</p>
        </div>
      </div>
      <div className="worker-card">
        {sent ? <div className="worker-success"><span className="check"><Check size={24} /></span><h3>Message sent.</h3><p>Thank you. We have received your message and will get back to you during support hours.</p></div> : <form onSubmit={submit} noValidate>
          <div className="worker-form-header"><span className="worker-form-icon"><Mail size={20} /></span><div><h3>Send a message</h3><p>Share your details and we will respond as soon as we can.</p></div></div>
          <Field label="Name *"><input autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field>
          <Field label="Mobile number *"><input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="10-digit mobile or +91 mobile" maxLength={20} required /></Field>
          <Field label="Email"><input type="email" autoComplete="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></Field>
          <Field label="Message *"><textarea rows={4} value={form.message} onChange={(event) => setForm({ ...form, message: event.target.value })} required /></Field>
          {error && <p className="booking-error">{error}</p>}
          <button className="worker-submit" disabled={busy}>{busy ? 'Sending…' : <>Send message <ArrowRight size={17} /></>}</button>
        </form>}
      </div>
    </section>
  </main>;
}

function PrivacyPage() {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <main className="legal-page">
    <article className="legal-wrap">
      <p className="eyebrow">Legal</p>
      <h1>Privacy Policy</h1>
      <p className="legal-updated">Last updated: August 2026</p>
      <p>One Call Home Solution Services (“we”, “us”, or “our”) respects your privacy and is committed to protecting the information you provide when using our website and services.</p>
      <p>By using our website or booking a service with us, you acknowledge the practices described in this Privacy Policy.</p>
      <h2>1. Information We Collect</h2>
      <p>When you use our website or book a service, we may collect information such as:</p>
      <ul>
        <li>Name</li>
        <li>Mobile phone number</li>
        <li>Email address, when provided</li>
        <li>Service address and location details</li>
        <li>Selected service and booking details</li>
        <li>Preferred date and time</li>
        <li>Price offers or booking-related messages</li>
        <li>Payment information or payment screenshots where required</li>
        <li>Messages submitted through our Contact Us form</li>
      </ul>
      <p>We only request information that is reasonably necessary to provide, manage, and support our services.</p>
      <h2>2. How We Use Your Information</h2>
      <p>We may use the information collected to:</p>
      <ul>
        <li>Process and manage service bookings</li>
        <li>Contact you regarding your booking</li>
        <li>Confirm, negotiate, reschedule, or update bookings</li>
        <li>Provide service-related reminders and notifications</li>
        <li>Respond to customer enquiries and support requests</li>
        <li>Process or verify payments where applicable</li>
        <li>Improve our services and customer experience</li>
        <li>Maintain records necessary for business operations</li>
      </ul>
      <h2>3. Communication</h2>
      <p>We may contact you using the phone number or email address you provide.</p>
      <p>Service-related communications may be sent through available communication channels such as:</p>
      <ul>
        <li>SMS</li>
        <li>WhatsApp</li>
        <li>Email</li>
        <li>Phone calls</li>
      </ul>
      <p>These communications may include booking confirmations, reminders, status updates, service-related information, and responses to customer enquiries.</p>
      <h2>4. Third-Party Service Providers</h2>
      <p>We may use trusted third-party services to operate parts of our website and provide our services.</p>
      <p>These may include services used for:</p>
      <ul>
        <li>Database and application hosting</li>
        <li>Email delivery</li>
        <li>SMS communication</li>
        <li>WhatsApp communication</li>
        <li>Payment processing or payment verification</li>
      </ul>
      <p>These providers may process information as necessary to provide their respective services.</p>
      <h2>5. Payment Information</h2>
      <p>Where payment screenshots or payment-related information are submitted through our website, they may be stored and reviewed for payment verification and booking-related purposes.</p>
      <p>We do not request or intentionally store unnecessary banking passwords, UPI PINs, card PINs, or other confidential authentication credentials.</p>
      <h2>6. Data Security</h2>
      <p>We take reasonable technical and organizational measures to protect customer information from unauthorized access, alteration, disclosure, or misuse.</p>
      <p>However, no method of electronic storage or transmission over the internet can be guaranteed to be completely secure.</p>
      <h2>7. Data Retention</h2>
      <p>We retain customer and booking information for as long as reasonably necessary for providing services, customer support, business records, dispute resolution, security, and other legitimate business purposes.</p>
      <p>Some information may be retained for longer when required by applicable legal or regulatory requirements.</p>
      <h2>8. Your Information</h2>
      <p>You may contact us if you have questions about the personal information we hold about you or if you believe your information requires correction.</p>
      <p>Requests may be subject to reasonable verification to protect customer information and prevent unauthorized access.</p>
      <h2>9. Cookies and Website Data</h2>
      <p>Our website may use necessary technical mechanisms such as session information, browser storage, or similar technologies required for website functionality, authentication, and security.</p>
      <p>We do not use customer information for purposes unrelated to operating and improving our services unless otherwise stated or required.</p>
      <h2>10. Children’s Privacy</h2>
      <p>Our services are intended for general customers and are not specifically directed toward children.</p>
      <p>We do not knowingly collect personal information from children for purposes unrelated to providing our services.</p>
      <h2>11. Changes to This Privacy Policy</h2>
      <p>We may update this Privacy Policy from time to time to reflect changes to our services, technology, or applicable requirements.</p>
      <p>Any changes will be published on this page with an updated “Last Updated” date.</p>
      <h2>12. Contact Us</h2>
      <p>If you have questions about this Privacy Policy or how your information is handled, you can contact us:</p>
      <p><strong>One Call Home Solution Services</strong></p>
      <div className="legal-contact">
        <a className="contact-phone" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={18} /> {PHONE}</a>
        <a className="contact-phone" href="tel:+918788250223"><Phone size={18} /> {PHONE_ALT}</a>
        <a className="contact-email" href={`mailto:${EMAIL}`}><Mail size={18} /> {EMAIL}</a>
        <p className="contact-hours"><MapPin size={16} /> Serving Nashik and nearby areas</p>
        <p className="contact-hours"><Clock size={16} /> Support hours: 9:00 AM – 9:00 PM</p>
      </div>
    </article>
  </main>;
}

function TermsPage() {
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return <main className="legal-page">
    <article className="legal-wrap">
      <p className="eyebrow">Legal</p>
      <h1>Terms & Conditions</h1>
      <p className="legal-updated">Last updated: August 2026</p>
      <p>These Terms & Conditions apply to the use of the website and services of One Call Home Solution Services.</p>
      <p>By using our website or booking a service with us, you acknowledge these Terms & Conditions.</p>
      <h2>1. About Us</h2>
      <p><strong>One Call Home Solution Services</strong> provides home services in Nashik and nearby areas.</p>
      <h2>2. Service Area</h2>
      <p>We serve Nashik and nearby areas.</p>
      <h2>3. Support Hours</h2>
      <p>Support hours are 9:00 AM – 9:00 PM.</p>
      <h2>4. Contact</h2>
      <p>You can contact us using the phone numbers or email address below.</p>
      <div className="legal-contact">
        <a className="contact-phone" href={`tel:${PUBLIC_BUSINESS_PHONE}`}><Phone size={18} /> {PHONE}</a>
        <a className="contact-phone" href="tel:+918788250223"><Phone size={18} /> {PHONE_ALT}</a>
        <a className="contact-email" href={`mailto:${EMAIL}`}><Mail size={18} /> {EMAIL}</a>
        <p className="contact-hours"><MapPin size={16} /> Serving Nashik and nearby areas</p>
        <p className="contact-hours"><Clock size={16} /> Support hours: 9:00 AM – 9:00 PM</p>
      </div>
      <h2>5. Privacy</h2>
      <p>How we handle personal information is described in our <a href="#/privacy">Privacy Policy</a>.</p>
      <h2>6. Changes to These Terms</h2>
      <p>We may update these Terms & Conditions from time to time. Any changes will be published on this page with an updated “Last Updated” date.</p>
    </article>
  </main>;
}

function BookingModal({ initialCategoryId = '', initialServiceId = '', onClose }: { initialCategoryId?: string; initialServiceId?: string; onClose: () => void }) {
  const [services, setServices] = useState<Service[]>([]); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [receipt, setReceipt] = useState<BookingReceipt>(); const [file, setFile] = useState<File>(); const [preview, setPreview] = useState('');
  const [form, setForm] = useState({ customerName: '', customerPhone: '', customerEmail: '', houseUnit: '', buildingStreet: '', areaLocality: '', landmark: '', city: '', categoryId: initialCategoryId, serviceId: initialServiceId, requestedDate: '', requestedTime: '', customerNotes: '', customerOffer: '', negotiationMessage: '', paymentMethod: 'cash' });
  const [addressErrors, setAddressErrors] = useState<Partial<Record<'houseUnit' | 'buildingStreet' | 'areaLocality' | 'landmark' | 'city', string>>>({});
  useEffect(() => { void api.listServices().then(setServices).catch((reason: Error) => setError(reason.message)); }, []);
  useEffect(() => {
    if (initialServiceId) {
      const service = services.find((item) => item.id === initialServiceId);
      setForm((current) => ({ ...current, categoryId: service?.category.id ?? initialCategoryId, serviceId: initialServiceId }));
      return;
    }
    setForm((current) => ({ ...current, categoryId: initialCategoryId, serviceId: '' }));
  }, [initialCategoryId, initialServiceId, services]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const categories = useMemo(() => [...services.reduce((all, service) => all.set(service.category.id, service.category), new Map<string, Service['category']>()).values()].sort((left, right) => left.name.localeCompare(right.name)), [services]);
  const categoryServices = useMemo(() => form.categoryId ? services.filter((service) => service.category.id === form.categoryId) : [], [services, form.categoryId]);
  const slots = availableBookingSlots(form.requestedDate);
  useEffect(() => {
    setForm((current) => {
      const { date } = indiaNow();
      const requestedDate = current.requestedDate && current.requestedDate < date ? '' : current.requestedDate;
      const requestedTime = availableBookingSlots(requestedDate).some((slot) => slot.value === current.requestedTime) ? current.requestedTime : '';
      if (requestedDate === current.requestedDate && requestedTime === current.requestedTime) return current;
      return { ...current, requestedDate, requestedTime };
    });
  }, [form.requestedDate]);
  const set = (key: keyof typeof form) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [key]: event.target.value });
  const selected = services.find((service) => service.id === form.serviceId);
  function chooseFile(event: ChangeEvent<HTMLInputElement>) { const next = event.target.files?.[0]; setError(''); if (!next) return; if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) return setError('Screenshot must be a JPEG, PNG, or WebP image.'); if (next.size > 5 * 1024 * 1024) return setError('Screenshot must be 5 MB or smaller.'); if (preview) URL.revokeObjectURL(preview); setFile(next); setPreview(URL.createObjectURL(next)); }
  async function submit(event: FormEvent) { event.preventDefault(); const addressCheck = validateStructuredAddress(form); setAddressErrors(addressCheck.errors); if (!addressCheck.valid) return setError('Please enter a valid address.'); if (!form.customerName || !form.customerPhone || !form.serviceId || !form.requestedDate || !form.requestedTime) return setError('Please complete all required details to request a booking.'); if (form.negotiationMessage && !form.customerOffer) return setError('An offered price is required with a negotiation message.'); if (form.customerOffer && Number(form.customerOffer) <= 0) return setError('Enter a valid offer amount, or leave it blank.'); if (form.paymentMethod === 'upi' && !file) return setError('UPI bookings require a payment screenshot for verification.'); const canonicalPhone = normalizeIndianMobile(form.customerPhone); if (!canonicalPhone) return setError('Enter a valid 10-digit Indian mobile number.'); setBusy(true); setError(''); try { const created = await api.createBooking({ ...form, customerPhone: canonicalPhone, ...addressCheck.value, customerEmail: form.customerEmail.trim() || undefined, paymentMethod: form.paymentMethod, customerOffer: form.customerOffer ? Number(form.customerOffer) : undefined, negotiationMessage: form.negotiationMessage || undefined, customerNotes: form.customerNotes || undefined }); if (form.paymentMethod === 'upi' && file) await api.uploadScreenshot(created.orderId, canonicalPhone, file); setReceipt(created); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Booking request failed.'); } finally { setBusy(false); } }
  return <div className="booking-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}><section className="booking-modal" role="dialog" aria-modal="true" aria-label="Request a booking">{receipt ? <div className="booking-success"><span className="check"><Check size={32} /></span><p className="booking-success-kicker">Request received</p><h2>Your order is {receipt.orderId}</h2><p className="booking-success-desc">Keep this ID private and use it with your phone number in the booking tracker. {receipt.paymentMethod === 'upi' ? 'Your payment proof is awaiting verification.' : 'Our team will review your request.'}</p><div className="booking-summary"><div><span>Service</span><strong>{selected?.name ?? 'Selected service'}</strong></div><div><span>Requested time</span><strong>{receipt.requestedDate} · {atTime(receipt.requestedTime)}</strong></div><div><span>Payment</span><strong>{pretty(receipt.paymentVerificationStatus)}</strong></div></div><button className="booking-done" onClick={onClose}>Done</button></div> : <><div className="booking-header"><div><p className="booking-kicker">Request a service</p><h2 className="booking-title">Tell us what your home needs.</h2></div><button className="booking-close" onClick={onClose} aria-label="Close booking form"><X size={19} /></button></div><form className="booking-body" onSubmit={submit} noValidate><div className="booking-grid-2"><Field label="Full name *"><input autoComplete="name" value={form.customerName} onChange={set('customerName')} /></Field><Field label="Phone number *"><input type="tel" autoComplete="tel" value={form.customerPhone} onChange={(event) => setForm({ ...form, customerPhone: event.target.value })} placeholder="10-digit mobile or +91 mobile" maxLength={20} /></Field></div><Field label="Email address"><input type="email" autoComplete="email" value={form.customerEmail} onChange={set('customerEmail')} /></Field><Field label="Service category *"><select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value, serviceId: '' })}><option value="">Select a category</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></Field><Field label="Service *"><select value={form.serviceId} onChange={set('serviceId')} disabled={!form.categoryId}><option value="">{form.categoryId ? 'Select a service' : 'Choose a category first'}</option>{categoryServices.map((service) => <option value={service.id} key={service.id}>{service.name} · {money(service.startingPrice)}</option>)}</select></Field>{selected && <div className="selected-service"><p className="selected-service-label">Selected service</p><div className="selected-service-row"><strong>{selected.name}</strong><span>{money(selected.startingPrice)}</span></div></div>}<div className="address-fields"><div className="booking-grid-2"><Field label="House / Flat / Shop No. *"><input value={form.houseUnit} onChange={set('houseUnit')} placeholder="Flat 302" />{addressErrors.houseUnit && <span className="field-error">{addressErrors.houseUnit}</span>}</Field><Field label="Building / Street / Road *"><input value={form.buildingStreet} onChange={set('buildingStreet')} placeholder="Al Noor Apartment, MG Road" />{addressErrors.buildingStreet && <span className="field-error">{addressErrors.buildingStreet}</span>}</Field></div><div className="booking-grid-2"><Field label="Area / Locality *"><input value={form.areaLocality} onChange={set('areaLocality')} placeholder="Mumbra" />{addressErrors.areaLocality && <span className="field-error">{addressErrors.areaLocality}</span>}</Field><Field label="City *"><input value={form.city} onChange={set('city')} placeholder="Thane" />{addressErrors.city && <span className="field-error">{addressErrors.city}</span>}</Field></div><Field label="Landmark"><input value={form.landmark} onChange={set('landmark')} placeholder="Near City Hospital" />{addressErrors.landmark && <span className="field-error">{addressErrors.landmark}</span>}</Field></div><div className="booking-grid-2"><Field label="Requested date *"><input type="date" min={indiaNow().date} value={form.requestedDate} onChange={(event) => { const requestedDate = event.target.value; const { date } = indiaNow(); if (requestedDate && requestedDate < date) return; const requestedTime = availableBookingSlots(requestedDate).some((slot) => slot.value === form.requestedTime) ? form.requestedTime : ''; setForm({ ...form, requestedDate, requestedTime }); }} /></Field><Field label="Requested time *"><select value={form.requestedTime} onChange={set('requestedTime')}><option value="">{form.requestedDate && slots.length === 0 ? 'No slots left today' : 'Select a time slot'}</option>{slots.map((slot) => <option value={slot.value} key={slot.value}>{slot.label}</option>)}</select></Field></div><Field label="Notes for our team"><textarea rows={2} value={form.customerNotes} onChange={set('customerNotes')} /></Field><div className="offer-box"><div className="offer-head"><span className="offer-icon"><Sparkles size={16} /></span><div><p className="offer-title">Optional price discussion</p><p className="offer-sub">An offer can be reviewed by our team; it does not confirm a booking.</p></div></div><div className="booking-grid-2"><Field label="Your offered price (₹)"><input type="number" min="0" value={form.customerOffer} onChange={set('customerOffer')} /></Field><Field label="Offer message"><input value={form.negotiationMessage} onChange={set('negotiationMessage')} /></Field></div></div><div className="payment-choice"><p className="selected-service-label">Payment preference *</p><div className="payment-options"><label><input type="radio" name="payment" value="cash" checked={form.paymentMethod === 'cash'} onChange={set('paymentMethod')} /> Cash</label><label><input type="radio" name="payment" value="upi" checked={form.paymentMethod === 'upi'} onChange={set('paymentMethod')} /> UPI</label></div>{form.paymentMethod === 'upi' && <div className="upi-panel"><img src="/upi-qr.jpeg" alt="UPI payment QR code" /><div><strong>Pay to UPI ID: {UPI_ID}</strong><p>After payment, upload a JPEG, PNG, or WebP proof (up to 5 MB). Payment is only confirmed after admin verification.</p><label className="upload-control"><Upload size={16} /> Choose screenshot<input type="file" accept="image/jpeg,image/png,image/webp" onChange={chooseFile} /></label>{preview && <img className="screenshot-preview" src={preview} alt="Selected payment screenshot preview" />}</div></div>}</div>{error && <p className="booking-error">{error}</p>}<button className="booking-submit" disabled={busy}>{busy ? 'Sending request…' : <>Request booking <ArrowRight size={17} /></>}</button><p className="booking-note">We confirm availability before finalising your appointment.</p></form></>}</section></div>;
}

function Admin() {
  const [admin, setAdmin] = useState<Admin>(); const [bookingSearch, setBookingSearch] = useState(''); const [bookingStatusFilter, setBookingStatusFilter] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [success, setSuccess] = useState(''); const [tab, setTab] = useState<'bookings' | 'services' | 'workers'>('bookings'); const [bookings, setBookings] = useState<AdminBooking[]>([]); const [services, setServices] = useState<AdminService[]>([]); const [workerRows, setWorkerRows] = useState<Worker[]>([]); const [selected, setSelected] = useState<AdminBooking>(); const [busy, setBusy] = useState(false); const [proof, setProof] = useState(''); const [actionForm, setActionForm] = useState({ acceptedPrice: '', confirmedDate: today, confirmedTime: '', counterPrice: '', message: '', reason: '', slotDate: today, startTime: '', endTime: '' });
  const loadBookings = async (search = bookingSearch, status = bookingStatusFilter) => { const query = new URLSearchParams(); if (search.trim()) query.set('search', search.trim()); if (status) query.set('status', status); setBookings(await api.adminBookings(query.size ? '?' + query.toString() : '')); };
  const load = async (next = tab) => { if (next === 'bookings') await loadBookings(); if (next === 'services') setServices(await api.adminServices()); if (next === 'workers' && admin?.role === 'SUPER_ADMIN') setWorkerRows(await api.workers()); };
  useEffect(() => { void fetch(`${clientApiBase}/api/auth/me`, { credentials: 'include' }).then(async (response) => { if (response.ok) { const data = await response.json() as { data: { admin: Admin } }; setAdmin(data.data.admin); try { setBookings(await api.adminBookings()); } catch { setError('Unable to load dashboard.'); } } }); }, []);
  async function login(event: FormEvent) { event.preventDefault(); setBusy(true); setError(''); setSuccess(''); try { const response = await fetch(`${clientApiBase}/api/auth/login`, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) }); const data = await response.json() as { data?: { admin: Admin }; error?: { message?: string } }; if (!response.ok || !data.data) throw new Error(data.error?.message ?? 'Login failed'); setAdmin(data.data.admin); setBookings(await api.adminBookings()); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Login failed.'); } finally { setBusy(false); } }
  async function run(work: () => Promise<unknown>) { const orderId = selected?.order_id; setBusy(true); setError(''); setSuccess(''); try { const result = await work(); await load(); if (orderId) setSelected(await api.adminBooking(orderId)); if (typeof result === 'string') setSuccess(result); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action failed.'); } finally { setBusy(false); } }
  async function removeBooking(orderId: string) { if (!window.confirm('Permanently delete this completed booking?\n\nThis will remove the booking, negotiations, alternative slots, SMS logs, and any stored UPI payment screenshot. This cannot be undone.')) return; setBusy(true); setError(''); setSuccess(''); try { await api.deleteBooking(orderId); await loadBookings(); setSelected(undefined); setSuccess('Booking deleted permanently.'); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not delete booking.'); } finally { setBusy(false); } }
  async function switchTab(next: 'bookings' | 'services' | 'workers') { setTab(next); setSelected(undefined); setSuccess(''); try { await load(next); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load that section.'); } }
  useEffect(() => { if (!admin || tab !== 'bookings') return; const timer = window.setTimeout(() => { void loadBookings(); }, 300); return () => window.clearTimeout(timer); }, [bookingSearch, bookingStatusFilter]);
  async function selectBooking(item?: AdminBooking) { if (!item) { setSelected(undefined); return; } const detail = await api.adminBooking(item.order_id); setActionForm({ ...actionForm, acceptedPrice: detail.customer_offer ?? detail.original_price ?? '', confirmedDate: detail.requested_date, confirmedTime: detail.requested_time, slotDate: detail.requested_date, startTime: detail.requested_time, endTime: '' }); setSelected(detail); }
  if (!admin) return <><EmergencyBanner /><main className="admin-login"><section className="admin-login-card"><span className="admin-login-icon"><LockKeyhole size={27} /></span><p className="eyebrow">Secure admin access</p><h1>Manage home-service requests.</h1><p>Sign in with your real administrator account to review bookings, service rates, and worker applications.</p><form onSubmit={login}><Field label="Email"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field><Field label="Password"><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></Field>{error && <Notice>{error}</Notice>}<button className="button" disabled={busy}> <LockKeyhole size={16} /> {busy ? 'Signing in…' : 'Sign in securely'}</button></form><a className="text-link" href="#/">View website</a></section></main></>;
  const pendingPayment = bookings.filter((booking) => booking.payment_verification_status === 'pending_verification').length;
  return <main className="admin-shell">
    <header className="admin-header"><Brand /><div><span className="status-pill status-confirmed">{admin.role}</span><a className="button ghost small" href="#/">View website</a></div></header>
    <section className="admin-intro"><p className="eyebrow">Operations dashboard</p><h1>Welcome back.</h1><p>Review customer requests and keep the service catalog current.</p></section>
    <div className="admin-stats"><div className="admin-stat"><strong>{bookings.length}</strong><span>Bookings</span></div><div className="admin-stat"><strong>{bookings.filter((booking) => booking.booking_status === 'PENDING').length}</strong><span>Awaiting review</span></div><div className="admin-stat"><strong>{pendingPayment}</strong><span>UPI proofs to check</span></div></div>
    <div className="admin-tabs"><button className={`tab-button ${tab === 'bookings' ? 'active' : ''}`} onClick={() => void switchTab('bookings')}>Bookings <span className="tab-badge">{bookings.length}</span></button><button className={`tab-button ${tab === 'services' ? 'active' : ''}`} onClick={() => void switchTab('services')}>Service rates</button>{admin.role === 'SUPER_ADMIN' && <button className={`tab-button ${tab === 'workers' ? 'active' : ''}`} onClick={() => void switchTab('workers')}>Worker interest</button>}</div>
    {error && <Notice>{error}</Notice>}
    {success && <SuccessNotice>{success}</SuccessNotice>}
    {tab === 'bookings' && <><div className="admin-search-toolbar"><input aria-label="Search bookings" value={bookingSearch} onChange={(event) => setBookingSearch(event.target.value)} placeholder="Search by Order ID, customer name or phone..." /><select aria-label="Filter booking status" value={bookingStatusFilter} onChange={(event) => setBookingStatusFilter(event.target.value)}><option value="">All Statuses</option>{['PENDING','NEGOTIATING','AWAITING_CUSTOMER','CONFIRMED','COMPLETED','REJECTED','CANCELLED'].map((status) => <option key={status} value={status}>{pretty(status)}</option>)}</select><button className="button ghost small" onClick={() => { setBookingSearch(''); setBookingStatusFilter(''); }}>Clear</button></div><p className="filter-summary">{bookings.length} booking{bookings.length === 1 ? '' : 's'} found</p><AdminBookings rows={bookings} selected={selected} setSelected={(item) => { void selectBooking(item); }} busy={busy} actionForm={actionForm} setActionForm={setActionForm} run={run} onDelete={removeBooking} setProof={setProof} /></>}
    {tab === 'services' && <AdminServices rows={services} busy={busy} run={run} />}
    {tab === 'workers' && <AdminWorkers rows={workerRows} busy={busy} run={run} />}
    {proof && <div className="booking-overlay proof-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setProof(''); }}><div className="proof-modal"><button className="booking-close" onClick={() => setProof('')}><X /></button><img src={proof} alt="Customer UPI payment proof" /></div></div>}
  </main>;
}
function AdminBookings({ rows, selected, setSelected, busy, actionForm, setActionForm, run, onDelete, setProof }: { rows: AdminBooking[]; selected: AdminBooking | undefined; setSelected: (booking?: AdminBooking) => void; busy: boolean; actionForm: { acceptedPrice: string; confirmedDate: string; confirmedTime: string; counterPrice: string; message: string; reason: string; slotDate: string; startTime: string; endTime: string }; setActionForm: (next: typeof actionForm) => void; run: (work: () => Promise<unknown>) => void; onDelete: (orderId: string) => void; setProof: (url: string) => void }) { const set = (key: keyof typeof actionForm) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setActionForm({ ...actionForm, [key]: event.target.value }); const timeSlots = <><option value="">Select a time slot</option>{adminTimeSlots.map((slot) => <option key={slot.value} value={slot.value}>{slot.label}</option>)}</>; if (!selected) return <section className="admin-panel"><div className="admin-table">{rows.map((booking) => <button className="booking-row" key={booking.order_id} onClick={() => setSelected(booking)}><span><strong>{booking.customer_name}</strong><small>{booking.order_id}</small></span><span>{booking.service_name}</span><span>{booking.requested_date} · {atTime(booking.requested_time)}</span><span className={statusClass(booking.booking_status)}>{pretty(booking.booking_status)}</span></button>)}</div>{!rows.length && <div className="empty-panel">No bookings found.</div>}</section>; const bookingStatus = String(selected.booking_status ?? '').toUpperCase(); return <section className="admin-detail"><button className="back" onClick={() => setSelected(undefined)}>← All bookings</button><div className="status-top"><div><p className="eyebrow">{selected.order_id}</p><h2>{selected.service_name}</h2><p>{selected.customer_name} · {selected.customer_phone} · {selected.customer_email}</p></div><span className={statusClass(selected.booking_status)}>{pretty(selected.booking_status)}</span></div><div className="admin-detail-grid"><div><strong>Address</strong><p>{selected.address}</p></div><div><strong>Requested appointment</strong><p>{selected.requested_date} · {atTime(selected.requested_time)}</p></div><div><strong>Payment</strong><p>{pretty(selected.payment_method)} · {pretty(selected.payment_verification_status)}</p></div><div><strong>Pricing</strong><p>{selected.accepted_price ? `Accepted ${money(selected.accepted_price)}` : selected.counter_price ? `Counter ${money(selected.counter_price)}` : money(selected.original_price)}</p></div></div>{selected.customer_notes && <p className="admin-notes"><strong>Customer notes:</strong> {selected.customer_notes}</p>}{selected.payment_method === 'upi' && <div className="admin-action-card"><h3>UPI payment proof</h3><div className="actions"><button className="button ghost small" disabled={busy} onClick={() => void run(async () => setProof((await api.adminScreenshotUrl(selected.order_id)).url))}><Eye size={16} /> View proof</button>{selected.payment_verification_status !== 'verified' && <><button className="button small" disabled={busy} onClick={() => run(() => api.verifyPayment(selected.order_id))}>Verify payment</button><button className="button ghost small" disabled={busy} onClick={() => run(() => api.rejectPayment(selected.order_id))}>Reject payment</button></>}</div></div>}{['PENDING', 'NEGOTIATING'].includes(bookingStatus) && <div className="admin-action-grid"><div className="admin-action-card"><h3>Confirm booking</h3><div className="booking-grid-2"><Field label="Accepted price"><input type="number" min="0" value={actionForm.acceptedPrice} onChange={set('acceptedPrice')} /></Field><Field label="Date"><input type="date" min={today} value={actionForm.confirmedDate} onChange={set('confirmedDate')} /></Field><Field label="Time"><select value={actionForm.confirmedTime} onChange={set('confirmedTime')}>{timeSlots}</select></Field><Field label="Admin notes"><input value={actionForm.message} onChange={set('message')} /></Field></div><button className="button small" disabled={busy || !actionForm.acceptedPrice || !actionForm.confirmedTime} onClick={() => run(() => api.confirmBooking(selected.order_id, { acceptedPrice: Number(actionForm.acceptedPrice), confirmedDate: actionForm.confirmedDate, confirmedTime: actionForm.confirmedTime, adminNotes: actionForm.message || undefined }))}>Confirm booking</button></div><div className="admin-action-card"><h3>Counter offer</h3><Field label="Counter price"><input type="number" min="0" value={actionForm.counterPrice} onChange={set('counterPrice')} /></Field><Field label="Message"><input value={actionForm.message} onChange={set('message')} /></Field><button className="button small" disabled={busy || !actionForm.counterPrice} onClick={() => run(() => api.counterBooking(selected.order_id, { counterPrice: Number(actionForm.counterPrice), message: actionForm.message || undefined }))}>Send counter offer</button></div><div className="admin-action-card"><h3>Alternative slot</h3><div className="booking-grid-2"><Field label="Date"><input type="date" min={today} value={actionForm.slotDate} onChange={set('slotDate')} /></Field><Field label="Start time"><select value={actionForm.startTime} onChange={set('startTime')}>{timeSlots}</select></Field><Field label="End time"><select value={actionForm.endTime} onChange={set('endTime')}>{timeSlots}</select></Field></div><button className="button small" disabled={busy || !actionForm.startTime || !actionForm.endTime} onClick={() => run(() => api.addAdminSlot(selected.order_id, { date: actionForm.slotDate, startTime: actionForm.startTime, endTime: actionForm.endTime }))}>Propose slot</button></div><div className="admin-action-card"><h3>Reject request</h3><Field label="Reason"><input value={actionForm.reason} onChange={set('reason')} /></Field><button className="button ghost small" disabled={busy} onClick={() => run(() => api.rejectBooking(selected.order_id, { reason: actionForm.reason || undefined }))}>Reject booking</button></div></div>}{bookingStatus === 'CONFIRMED' && <div className="admin-action-grid"><div className="admin-action-card"><h3>Confirmed appointment</h3><button className="button small" disabled={busy} onClick={() => run(async () => { const result = await api.sendBookingReminder(selected.order_id); if (!result.sent && result.alreadySent) return 'A reminder SMS was already sent for this booking.'; if (!result.sent) throw new Error('Reminder SMS could not be sent.'); return 'Reminder SMS sent successfully.'; })}>Send reminder</button><button className="button small" disabled={busy} onClick={() => run(async () => { await api.completeBooking(selected.order_id); return 'Service marked as completed.'; })}>Mark service as completed</button></div></div>}{bookingStatus === 'COMPLETED' && <div className="admin-action-grid"><div className="admin-action-card"><h3>Completed booking</h3><p>Permanently remove this booking and all related records after service has been delivered.</p><button className="button ghost small" disabled={busy} onClick={() => onDelete(selected.order_id)}>Delete booking</button></div></div>}{(selected.negotiations?.length ?? 0) > 0 && <div className="negotiation-history"><h3>Price discussion</h3>{selected.negotiations.map((item, index) => item ? <p key={`${item.created_at}-${index}`}><strong>{pretty(item.actor)}</strong> offered {money(item.offered_price)}{item.message ? ` — ${item.message}` : ''}</p> : null)}</div>}</section>; }
function AdminServices({ rows }: { rows: AdminService[]; busy: boolean; run: (work: () => Promise<unknown>) => void }) {
  type Edit = { price: string; active: boolean }; const [baseline, setBaseline] = useState<Record<string, Edit>>({}); const [edits, setEdits] = useState<Record<string, Edit>>({}); const [search, setSearch] = useState(''); const [category, setCategory] = useState(''); const [saving, setSaving] = useState(false); const [message, setMessage] = useState('');
  useEffect(() => { const next = Object.fromEntries(rows.map((service) => [service.id, { price: service.starting_price ?? '', active: Boolean(service.active) }])); setBaseline(next); setEdits((current) => Object.keys(current).length ? current : next); }, [rows]);
  const changed = rows.filter((service) => { const base = baseline[service.id]; const edit = edits[service.id] ?? base; return base && edit && (edit.price !== base.price || edit.active !== base.active); }); const categories = [...new Set(rows.map((service) => service.category_name))].sort(); const needle = search.trim().toLowerCase(); const visible = rows.filter((service) => (!category || service.category_name === category) && (!needle || `${service.name} ${service.category_name} ${service.slug}`.toLowerCase().includes(needle)));
  const edit = (id: string, patch: Partial<Edit>) => setEdits((current) => ({ ...current, [id]: { ...(current[id] ?? baseline[id]!), ...patch } }));
  async function save() { if (!changed.length || saving) return; setSaving(true); setMessage(''); try { const payload = changed.map((service) => { const value = edits[service.id]!; return { id: service.id, startingPrice: value.price === '' ? null : Number(value.price), active: Boolean(value.active) }; }); await api.updateServicesBulk(payload); setBaseline((current) => ({ ...current, ...Object.fromEntries(changed.map((service) => [service.id, edits[service.id]!])) })); setMessage('Service changes saved successfully.'); } catch { setMessage('Could not save service changes. No changes were applied. Please try again.'); } finally { setSaving(false); } }
  return <section className="admin-panel"><div className="admin-search-toolbar"><input aria-label="Search services" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search services..." /><select aria-label="Filter services by category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All Categories</option>{categories.map((name) => <option key={name} value={name}>{name}</option>)}</select><button className="button ghost small" onClick={() => { setSearch(''); setCategory(''); }}>Clear</button></div><div className="service-save-bar"><p className="filter-summary">{visible.length === rows.length ? `${rows.length} Services` : `${visible.length} of ${rows.length} services`}{changed.length ? ` · ${changed.length} unsaved change${changed.length === 1 ? '' : 's'}` : ''}</p><button className="button small" disabled={!changed.length || saving} onClick={() => void save()}>{saving ? 'Saving...' : 'Save Changes'}</button></div>{message && <p className={message.startsWith('Service changes saved') ? 'notice success' : 'booking-error'}>{message}</p>}<div className="admin-table service-admin-table">{visible.map((service) => { const value = edits[service.id] ?? baseline[service.id] ?? { price: service.starting_price ?? '', active: Boolean(service.active) }; const modified = baseline[service.id] && (value.price !== baseline[service.id]!.price || value.active !== baseline[service.id]!.active); return <div className={`booking-row ${modified ? 'service-modified' : ''}`} key={service.id}><span><strong>{service.name}</strong><small>{service.category_name}{modified ? ' · Modified' : ''}</small></span><input type="number" min="0" value={value.price} onChange={(event) => edit(service.id, { price: event.target.value })} placeholder="Price on request" /><label className="toggle"><input type="checkbox" checked={value.active} onChange={() => edit(service.id, { active: !value.active })} /> Active</label></div>; })}</div>{!visible.length && <div className="empty-panel">No services found. Try another search or category.</div>}</section>;
}function AdminWorkers({ rows, busy, run }: { rows: Worker[]; busy: boolean; run: (work: () => Promise<unknown>) => void }) {
  const [openId, setOpenId] = useState<string>(); const counts = { pending: rows.filter((worker) => worker.status === 'PENDING').length, approved: rows.filter((worker) => worker.status === 'APPROVED').length, rejected: rows.filter((worker) => worker.status === 'REJECTED').length };
  const statusAction = (worker: Worker) => worker.status === 'PENDING' ? <><button className="button small" disabled={busy} onClick={() => run(() => api.updateWorker(worker.id, 'APPROVED'))}>Approve profile</button><button className="button ghost small" disabled={busy} onClick={() => run(() => api.updateWorker(worker.id, 'REJECTED'))}>Decline</button></> : worker.status === 'APPROVED' ? <button className="button ghost small" disabled={busy} onClick={() => run(() => api.updateWorker(worker.id, 'REJECTED'))}>Decline profile</button> : <button className="button small" disabled={busy} onClick={() => run(() => api.updateWorker(worker.id, 'APPROVED'))}>Approve profile</button>;
  return <section className="worker-admin-panel"><header className="worker-admin-header"><div><p className="eyebrow">Team management</p><h2>Worker Applications</h2></div><div className="worker-counts"><span>{rows.length} Total</span><span>{counts.pending} Pending</span><span>{counts.approved} Approved</span><span>{counts.rejected} Rejected</span></div></header>{rows.length ? <div className="worker-card-list">{rows.map((worker) => { const phone = worker.phone.replace(/\D/g, ''); const email = worker.email?.trim(); const open = openId === worker.id; return <article className="worker-application-card" key={worker.id}><header className="worker-card-header"><div><h3>{worker.name}</h3><p>Applied {new Date(worker.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p></div><span className={statusClass(worker.status)}>{pretty(worker.status)}</span></header><div className="worker-contact-grid"><div><span>Phone</span><strong>{worker.phone}</strong></div><div><span>Email</span><strong className={email ? '' : 'muted-value'}>{email || 'Email not provided'}</strong></div><div><span>Location</span><strong>{worker.address || 'Not provided'}</strong></div></div><div className="worker-details-grid"><div><span>Skills</span><strong>{worker.skills}</strong></div><div><span>Experience</span><strong className={worker.experience ? '' : 'muted-value'}>{worker.experience || 'Not provided'}</strong></div><div><span>Address</span><strong className={worker.address ? '' : 'muted-value'}>{worker.address || 'Not provided'}</strong></div><div><span>Notes</span><strong className={worker.notes ? '' : 'muted-value'}>{worker.notes || 'Not provided'}</strong></div></div><div className="worker-contact-actions"><a className="button ghost small" href={`tel:${phone}`}><Phone size={15} /> Call Worker</a>{email ? <a className="button ghost small" href={`mailto:${email}`}><Mail size={15} /> Email Worker</a> : <span className="button ghost small disabled"><Mail size={15} /> Email not provided</span>}<a className="button ghost small" href={`https://wa.me/91${phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} /> WhatsApp</a></div><div className="worker-status-actions"><button className="button ghost small" onClick={() => setOpenId(open ? undefined : worker.id)}><Eye size={15} /> {open ? 'Hide profile' : 'View profile'}</button>{statusAction(worker)}</div>{open && <div className="worker-profile"><h4>Applicant profile</h4><dl><div><dt>Full name</dt><dd>{worker.name}</dd></div><div><dt>Phone</dt><dd>{worker.phone}</dd></div><div><dt>Email</dt><dd>{email || 'Email not provided'}</dd></div><div><dt>Address</dt><dd>{worker.address || 'Not provided'}</dd></div><div><dt>Skills</dt><dd>{worker.skills}</dd></div><div><dt>Experience</dt><dd>{worker.experience || 'Not provided'}</dd></div><div><dt>Notes</dt><dd>{worker.notes || 'Not provided'}</dd></div><div><dt>Status</dt><dd>{pretty(worker.status)}</dd></div></dl></div>}</article>; })}</div> : <div className="worker-empty"><BriefcaseBusiness size={28} /><h3>No worker applications yet.</h3><p>New worker interest submissions will appear here.</p></div>}</section>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
