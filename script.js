/* AVEN — script.js
   1. Configuration   2. Helpers   3. Site links   4. Navigation   5. Reveals   6. Newsletter */

/* 1. Configuration ---------------------------------------------------------

   Site links — leave a value empty until the real destination exists.
   Empty links stay on the page (they scroll to the footer) and are dimmed. */
const EMAILJS = {
  publicKey: 'HZ6Rq_LucCAaIKwJQ',
  serviceId: 'service_qolihme',
  templateId: 'template_1s1zrom',
};
const SITE = {
  contactEmail: '',   // e.g. 'hello@yourdomain.com'
  instagramUrl: '',   // e.g. 'https://instagram.com/youraccount'
  pinterestUrl: '',   // e.g. 'https://pinterest.com/youraccount'
};

/* 2. Helpers */
const $ = (selector) => [...document.querySelectorAll(selector)];
const root = document.documentElement;

/* 3. Site links: use real destinations when configured, otherwise mark them as not set up */
const siteLinks = {
  contact: SITE.contactEmail && `mailto:${SITE.contactEmail}`,
  instagram: SITE.instagramUrl,
  pinterest: SITE.pinterestUrl,
};
$('[data-site-link]').forEach((link) => {
  const url = siteLinks[link.dataset.siteLink];
  if (!url) {
    link.classList.add('is-unset');
    link.title = 'Not set up yet — add it in script.js';
    return;
  }
  link.href = url;
  if (!url.startsWith('mailto:')) { link.target = '_blank'; link.rel = 'noopener'; }
});

/* 4. Navigation: sticky bar state + accessible mobile menu */
const nav = $('.nav')[0];
const toggle = $('.nav__toggle')[0];
const menu = $('.nav__links')[0];
const pageRegions = $('main, footer');
const mobileQuery = matchMedia('(max-width: 820px)');
const menuOpen = () => root.classList.contains('is-menu-open');

function setMenu(open, { restoreFocus = false } = {}) {
  root.classList.toggle('is-menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  pageRegions.forEach((region) => region.toggleAttribute('inert', open));   // keeps focus and taps out of the page behind
  if (open) requestAnimationFrame(() => menu.querySelector('a').focus());
  else if (restoreFocus) toggle.focus();
}

toggle.addEventListener('click', () => setMenu(!menuOpen(), { restoreFocus: true }));
$('.nav__links a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
mobileQuery.addEventListener('change', (e) => { if (!e.matches) setMenu(false); });

addEventListener('keydown', (e) => {
  if (!menuOpen()) return;
  if (e.key === 'Escape') { setMenu(false, { restoreFocus: true }); return; }
  if (e.key !== 'Tab') return;
  // Keep Tab inside the open menu: logo, links, close button
  const items = $('.nav .wordmark, .nav__links a, .nav__toggle');
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

const updateNav = () => nav.classList.toggle('is-scrolled', scrollY > 40);
addEventListener('scroll', updateNav, { passive: true });
updateNav();

/* 5. Reveals: CSS only hides these while <html> has .js, so without IntersectionObserver
   (or if this script never runs) everything is simply visible. */
const revealTargets = $('.reveal, .img-reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  revealTargets.forEach((el) => observer.observe(el));
} else {
  root.classList.remove('js');
  revealTargets.forEach((el) => el.classList.add('in'));
}
window.__avenReady = true;   // tells the inline <head> fallback that the script is running

/* 6. Newsletter: validate, send through EmailJS, report the real result */
const form = $('#newsletter-form')[0];
const emailInput = $('#email')[0];
const statusEl = $('#form-status')[0];
const interestEl = $('#form-interest')[0];
const submitBtn = form.querySelector('button');
let interest = '';

// "Join the Noir waitlist" links tell the form which fragrance the visitor is interested in
$('a[href="#newsletter"]').forEach((link) => link.addEventListener('click', () => {
  interest = link.dataset.interest || '';
  interestEl.textContent = interest ? `Waitlist: ${interest}` : '';
  interestEl.hidden = !interest;
}));

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
const isConfigured = () => Object.values(EMAILJS).every((v) => !v.startsWith('YOUR_'));

function showStatus(message, type = '') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`.trim();
  emailInput.setAttribute('aria-invalid', String(type === 'error'));
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (submitBtn.disabled) return;   // no duplicate submissions while loading
  const email = emailInput.value.trim();

  if (!email) { showStatus('Please enter your email address.', 'error'); emailInput.focus(); return; }
  if (!isValidEmail(email)) { showStatus('Enter a valid email address, for example name@domain.com.', 'error'); emailInput.focus(); return; }
  if (!isConfigured()) { showStatus('The signup form is not connected yet. Add your EmailJS keys in script.js.', 'error'); return; }
  if (!window.emailjs) { showStatus('Could not load the email service. Check your connection and try again.', 'error'); return; }

  submitBtn.disabled = true;
  showStatus('Sending…');
  try {
    emailjs.init({ publicKey: EMAILJS.publicKey });
    await emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, { user_email: email, fragrance_interest: interest || 'General' });
    showStatus('You’re on the list. Welcome to AVEN.', 'ok');
    form.reset();
  } catch (err) {
    showStatus('Your signup did not go through. Please try again in a moment.', 'error');
  } finally {
    submitBtn.disabled = false;
  }
});
