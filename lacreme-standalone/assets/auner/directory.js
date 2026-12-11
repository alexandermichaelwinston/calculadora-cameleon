(() => {
  'use strict';
  const lang = document.documentElement.lang.startsWith('es') ? 'es' : 'en';
  const t = lang === 'es' ? {
    openedEmail: 'Se preparó tu correo. Revisa los detalles y pulsa Enviar en tu aplicación. Esta página no ha enviado nada.',
    openedSms: 'Se preparó tu mensaje. Revisa los detalles y pulsa Enviar en tu aplicación. Esta página no ha enviado nada.',
    failedApp: 'Si no se abre tu aplicación, copia los detalles abajo y envíalos a Auner.',
    copied: 'Detalles copiados. Pégalos en tu correo o mensaje de texto para enviarlos.',
    copyFailed: 'No se pudo copiar automáticamente. Selecciona y copia los detalles de arriba.',
    count: (n) => `${n} ${n === 1 ? 'negocio' : 'negocios'} en este directorio`,
    photo: (n, all) => `Foto ${n} de ${all} · Proyecto en proceso`,
    source: 'Consulta de remodelación desde La Creme', name: 'Nombre', phone: 'Teléfono', city: 'Ciudad', project: 'Proyecto', timeline: 'Plazo', budget: 'Presupuesto', message: 'Detalles', referral: 'Referencia', page: 'Página', subject: 'Consulta de remodelación · La Creme · LC-AUNER', consent: 'El visitante autorizó compartir estos datos con Quality & Experience LLC (Auner) y Alex Pros Home & Pool (Michael Alexander).'
  } : {
    openedEmail: 'Your email is prepared. Review the details and press Send in your email app. This page has not sent anything.',
    openedSms: 'Your text is prepared. Review the details and press Send in your messaging app. This page has not sent anything.',
    failedApp: 'If your app does not open, copy the details below and send them to Auner.',
    copied: 'Details copied. Paste them into your email or text message to send.',
    copyFailed: 'Automatic copying was unavailable. Select and copy the details above.',
    count: (n) => `${n} ${n === 1 ? 'business' : 'businesses'} in this directory`,
    photo: (n, all) => `Photo ${n} of ${all} · Work in progress`,
    source: 'Remodeling inquiry from La Creme', name: 'Name', phone: 'Phone', city: 'City', project: 'Project', timeline: 'Timeline', budget: 'Budget', message: 'Project details', referral: 'Referral', page: 'Page', subject: 'Remodeling inquiry · La Creme · LC-AUNER', consent: 'The visitor authorized sharing these details with Quality & Experience LLC (Auner) and Alex Pros Home & Pool (Michael Alexander).'
  };

  // Attribution is kept only in memory. No names or contact fields are stored.
  const incoming = new URLSearchParams(window.location.search);
  const attribution = {};
  const safeValue = value => /^[a-zA-Z0-9._-]{1,80}$/.test(value || '') ? value : null;
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref']) {
    const value = safeValue(incoming.get(key));
    if (value) attribution[key] = value;
  }
  for (const link of document.querySelectorAll('[data-preserve-source]')) {
    const url = new URL(link.getAttribute('href'), window.location.origin);
    for (const [key, value] of Object.entries(attribution)) url.searchParams.set(key, value);
    link.href = url.pathname + url.search + url.hash;
  }

  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function smsLink(body) { return `sms:+12818812723${isIOS ? '&' : '?'}body=${encodeURIComponent(body)}`; }
  const quickText = lang === 'es'
    ? 'Hola Auner, te encontré en LaCreme.app. Me gustaría hablar sobre un proyecto de remodelación. Referencia: LC-AUNER.'
    : 'Hi Auner, I found you on LaCreme.app. I would like to discuss a remodeling project. Referral: LC-AUNER.';
  const sourceLines = Object.entries(attribution).map(([key, value]) => `${key}: ${value}`);
  const quickBody = [quickText, ...sourceLines].join('\n');
  for (const link of document.querySelectorAll('[data-quick-sms]')) link.href = smsLink(quickBody);

  const form = document.getElementById('project-request');
  if (form) {
    const feedback = document.getElementById('form-feedback');
    const review = document.getElementById('request-review');
    const preview = document.getElementById('request-preview');
    const buttons = form.querySelectorAll('[data-send-via]');
    const clean = (value, length = 160) => String(value || '').replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim().slice(0, length);
    function requestText() {
      const data = new FormData(form);
      const lines = [t.source, ''];
      for (const key of ['name', 'phone', 'city', 'project', 'timeline', 'budget', 'message']) {
        const value = clean(data.get(key), key === 'message' ? 1500 : 160);
        if (value) lines.push(`${t[key]}: ${value}`);
      }
      lines.push('', `${t.referral}: LC-AUNER`, `${t.page}: ${document.querySelector('link[rel="canonical"]').href}`);
      lines.push(`Source: ${attribution.utm_source || 'lacreme-directory'}`);
      for (const [key, value] of Object.entries(attribution)) if (key !== 'utm_source') lines.push(`${key}: ${value}`);
      lines.push('', t.consent);
      return lines.join('\n');
    }
    function updatePreview() { preview.textContent = requestText(); }
    form.addEventListener('input', () => { if (review.open) updatePreview(); feedback.textContent = ''; });
    review.addEventListener('toggle', () => { if (review.open) updatePreview(); });
    form.addEventListener('submit', event => event.preventDefault());
    for (const button of buttons) button.addEventListener('click', () => {
      if (!form.reportValidity()) return;
      const body = requestText();
      preview.textContent = body;
      review.open = true;
      const via = button.dataset.sendVia;
      feedback.textContent = `${via === 'email' ? t.openedEmail : t.openedSms} ${t.failedApp}`;
      const link = document.createElement('a');
      link.href = via === 'email'
        ? `mailto:contact@qualityexperience.com?cc=${encodeURIComponent('alexandermichaelwinston@gmail.com')}&subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(body)}`
        : smsLink(body);
      link.click();
    });
    document.getElementById('copy-request').addEventListener('click', async () => {
      if (!form.reportValidity()) return;
      const body = requestText();
      preview.textContent = body;
      try { await navigator.clipboard.writeText(body); feedback.textContent = t.copied; }
      catch (_) { feedback.textContent = t.copyFailed; }
    });
    const fields = form.querySelector('fieldset');
    if (fields) fields.disabled = false;
    for (const button of buttons) button.disabled = false;
  }

  const search = document.getElementById('business-search');
  const category = document.getElementById('business-category');
  if (search && category) {
    const listings = [...document.querySelectorAll('[data-listing]')];
    const normalized = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    function filter() {
      const query = normalized(search.value.trim());
      let visible = 0;
      for (const listing of listings) {
        const matchesText = !query || normalized(listing.dataset.search + ' ' + listing.textContent).includes(query);
        const matchesCategory = category.value === 'all' || listing.dataset.categories.split(' ').includes(category.value);
        listing.hidden = !(matchesText && matchesCategory);
        if (!listing.hidden) visible++;
      }
      document.getElementById('results-count').textContent = t.count(visible);
      document.getElementById('no-results').hidden = visible > 0;
    }
    search.addEventListener('input', filter);
    category.addEventListener('change', filter);
  }

  const dialog = document.getElementById('gallery-dialog');
  const galleryButtons = [...document.querySelectorAll('[data-gallery]')];
  if (dialog && galleryButtons.length) {
    let current = 0;
    let opener;
    function show(index) {
      current = (index + galleryButtons.length) % galleryButtons.length;
      const button = galleryButtons[current];
      const img = button.querySelector('img');
      const image = document.getElementById('lightbox-image');
      image.src = button.dataset.gallery;
      image.alt = img.alt;
      document.getElementById('lightbox-caption').textContent = button.dataset.caption;
      document.getElementById('lightbox-count').textContent = t.photo(current + 1, galleryButtons.length);
    }
    function close() { dialog.close(); }
    galleryButtons.forEach((button, index) => button.addEventListener('click', () => {
      if (typeof dialog.showModal !== 'function') { window.open(button.dataset.gallery, '_blank', 'noopener'); return; }
      opener = button;
      show(index);
      dialog.showModal();
      document.body.style.overflow = 'hidden';
      document.getElementById('lightbox-close').focus();
    }));
    document.getElementById('lightbox-close').addEventListener('click', close);
    document.getElementById('lightbox-prev').addEventListener('click', () => show(current - 1));
    document.getElementById('lightbox-next').addEventListener('click', () => show(current + 1));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      }
    });
    dialog.addEventListener('close', () => { document.body.style.overflow = ''; if (opener) opener.focus(); });
  }
})();
