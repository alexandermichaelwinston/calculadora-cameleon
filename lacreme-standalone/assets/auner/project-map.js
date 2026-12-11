(() => {
  'use strict';
  const section = document.getElementById('project-map');
  if (!section) return;
  const es = document.documentElement.lang.startsWith('es');
  const copy = es ? {
    coverage: city => `Zona de servicio: ${city}. Esta vista no representa proyectos terminados.`,
    projectArea: place => `Ubicación aproximada del proyecto: ${place}.`,
    empty: 'Los proyectos aprobados aparecerán aquí con su ubicación aproximada. El mapa de servicio no indica trabajos realizados.',
    unavailable: 'No se pudo cargar la galería de proyectos. Puedes explorar la zona de servicio y volver a intentarlo más tarde.',
    inProgress: 'En proceso', completed: 'Terminado', map: 'Ver zona en el mapa',
    month: 'Mes de finalización', business: 'Negocio', submit: 'Enviar para revisión',
    sending: 'Enviando para revisión…', success: reference => `Enviado para revisión. Referencia: ${reference}. El proyecto aparecerá en La Creme después de su aprobación.`,
    fail: 'No pudimos confirmar el envío. Tus datos siguen en el formulario; vuelve a intentarlo.',
    photo: 'Selecciona una fotografía JPEG o PNG de hasta 4 MB.',
    media: 'Usa una dirección HTTPS para el enlace público.',
    completeDate: 'Selecciona el mes de finalización del proyecto terminado.',
    notFuture: 'El mes de finalización no puede estar en el futuro.'
  } : {
    coverage: city => `Service area: ${city}. This view does not represent completed projects.`,
    projectArea: place => `Approximate project area: ${place}.`,
    empty: 'Approved project check-ins will appear here with their approximate locations. The service-area map does not indicate work already completed.',
    unavailable: 'The project gallery could not load. You can still explore the service area and try again later.',
    inProgress: 'In progress', completed: 'Completed', map: 'View area on map',
    month: 'Completion month', business: 'Business', submit: 'Submit for review',
    sending: 'Submitting for review…', success: reference => `Submitted for review. Reference: ${reference}. Your project will appear on La Creme after approval.`,
    fail: 'We could not confirm your submission. Your details are still in the form; please try again.',
    photo: 'Choose one JPEG or PNG photo up to 4 MB.',
    media: 'Use an HTTPS address for the public link.',
    completeDate: 'Choose the completion month for your completed project.',
    notFuture: 'The completion month cannot be in the future.'
  };
  const frame = document.getElementById('service-map-frame');
  const selector = document.getElementById('service-map-city');
  const mapsLink = document.getElementById('service-map-link');
  const mapStatus = document.getElementById('service-map-status');
  const friendlyRegion = es ? 'Gran Houston y comunidades cercanas' : 'Greater Houston and surrounding communities';
  function mapTo(query, label, zoom, project = false) {
    frame.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=${zoom}`;
    mapsLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
    frame.title = `${project ? (es ? 'Zona aproximada del proyecto' : 'Approximate project area') : (es ? 'Mapa de servicio' : 'Service area map')}: ${label}`;
    mapStatus.textContent = project ? copy.projectArea(label) : copy.coverage(label);
  }
  selector.addEventListener('change', () => {
    const value = selector.value;
    if (value === 'project') return;
    const extra = selector.querySelector('option[value="project"]');
    if (extra) extra.remove();
    if (value === 'greater-houston') mapTo('Greater Houston, TX', friendlyRegion, 9);
    else mapTo(`${value}, TX`, value, 10);
  });
  section.querySelectorAll('[data-map-city]').forEach(button => {
    button.addEventListener('click', () => {
      selector.value = button.dataset.mapCity;
      selector.dispatchEvent(new Event('change'));
    });
  });
  function projectOnMap(item) {
    const location = [item.neighborhood, item.city].filter(Boolean).join(', ');
    if (!location) return;
    let option = selector.querySelector('option[value="project"]');
    if (!option) { option = document.createElement('option'); option.value = 'project'; selector.appendChild(option); }
    option.textContent = `${es ? 'Proyecto' : 'Project'}: ${location}`;
    selector.value = 'project';
    mapTo(`${location}, TX`, location, item.neighborhood ? 12 : 10, true);
    document.getElementById('service-map-panel').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    selector.focus({ preventScroll: true });
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  }
  function safeImage(value) {
    if (typeof value !== 'string' || value.length > 2000) return null;
    try {
      const url = new URL(value, location.origin);
      if (url.protocol === 'https:' || (url.origin === location.origin && url.protocol === 'http:')) return url.href;
    } catch (_) { /* Ignore invalid photo URLs. */ }
    return null;
  }
  const projectList = document.getElementById('approved-projects');
  const projectMessage = document.getElementById('approved-projects-status');
  async function loadProjects() {
    try {
      const response = await fetch('/assets/auner/project-checkins.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('gallery');
      const data = await response.json();
      if (!Array.isArray(data.items)) throw new Error('gallery');
      const businessId = section.dataset.projectBusiness || '';
      const items = data.items.filter(item => item && typeof item === 'object' && ['in_progress', 'completed'].includes(item.stage) && (!businessId || item.businessId === businessId));
      projectList.replaceChildren();
      if (!items.length) { projectMessage.textContent = copy.empty; return; }
      projectMessage.textContent = es ? (items.length === 1 ? '1 proyecto aprobado' : `${items.length} proyectos aprobados`) : (items.length === 1 ? '1 approved project check-in' : `${items.length} approved project check-ins`);
      for (const item of items) {
        const article = node('article', 'project-checkin-card');
        const imageUrl = safeImage(item.photoUrl);
        if (imageUrl) {
          const img = document.createElement('img');
          img.src = imageUrl;
          img.alt = String(es ? item.photoAltEs || item.photoAlt || item.titleEs || item.title || '' : item.photoAlt || item.title || '');
          img.loading = 'lazy';
          img.decoding = 'async';
          article.appendChild(img);
        }
        const content = node('div', 'project-checkin-body');
        content.appendChild(node('span', `project-stage ${item.stage}`, item.stage === 'completed' ? copy.completed : copy.inProgress));
        content.appendChild(node('h3', '', String(es ? item.titleEs || item.title || '' : item.title || '')));
        if (item.businessName) content.appendChild(node('p', 'project-business', String(item.businessName)));
        const locationLabel = [item.neighborhood, item.city].filter(Boolean).join(', ');
        if (locationLabel) content.appendChild(node('p', 'project-location', locationLabel));
        const description = es ? item.descriptionEs || item.description : item.description;
        if (description) content.appendChild(node('p', '', String(description)));
        if (item.stage === 'completed' && /^\d{4}-\d{2}$/.test(item.completedMonth || '')) content.appendChild(node('p', 'project-month', `${copy.month}: ${item.completedMonth}`));
        if (locationLabel) {
          const button = node('button', 'button small secondary', copy.map);
          button.type = 'button';
          button.addEventListener('click', () => projectOnMap(item));
          content.appendChild(button);
        }
        article.appendChild(content);
        projectList.appendChild(article);
      }
    } catch (_) { projectMessage.textContent = copy.unavailable; }
  }
  loadProjects();

  const form = document.getElementById('project-checkin-form');
  const status = document.getElementById('checkin-submit-status');
  const submit = document.getElementById('checkin-submit-button');
  const referenceField = form.elements.namedItem('submission-reference');
  const stage = form.elements.namedItem('project-stage');
  const completed = form.elements.namedItem('completed-month');
  const fileInput = form.elements.namedItem('photo');
  const mediaInput = form.elements.namedItem('public-media-url');
  const businessInput = form.elements.namedItem('business-id');
  const businessName = form.elements.namedItem('business-name');
  const names = { 'quality-experience-houston': 'Quality & Experience LLC', 'alex-pros-home-pool': 'Alex Pros Home & Pool' };
  function newReference() {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    return `LC-PROJECT-${id}`;
  }
  referenceField.value = newReference();
  const currentMonth = new Date();
  completed.max = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
  function updateStage() {
    completed.required = stage.value === 'completed';
    document.getElementById('checkin-completed-label').textContent = es
      ? (completed.required ? 'Mes de finalización' : 'Mes de finalización (si corresponde)')
      : (completed.required ? 'Completion month' : 'Completion month (if applicable)');
    completed.setCustomValidity('');
  }
  stage.addEventListener('change', updateStage);
  businessInput.addEventListener('change', () => { businessName.value = names[businessInput.value] || ''; });
  businessName.value = names[businessInput.value] || '';
  updateStage();
  for (const input of [fileInput, mediaInput, completed]) input.addEventListener('input', () => input.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    status.textContent = '';
    const file = fileInput.files[0];
    if (file && (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 4 * 1024 * 1024 || !file.size)) {
      fileInput.setCustomValidity(copy.photo); fileInput.reportValidity(); return;
    }
    if (mediaInput.value.trim()) {
      try { if (new URL(mediaInput.value.trim()).protocol !== 'https:') throw new Error('url'); }
      catch (_) { mediaInput.setCustomValidity(copy.media); mediaInput.reportValidity(); return; }
    }
    if (completed.value && completed.value > completed.max) { completed.setCustomValidity(copy.notFuture); completed.reportValidity(); return; }
    if (!form.reportValidity()) return;
    businessName.value = names[businessInput.value] || '';
    const reference = referenceField.value || newReference();
    referenceField.value = reference;
    const data = new FormData(form);
    if (!file) data.delete('photo');
    submit.disabled = true;
    submit.textContent = copy.sending;
    status.textContent = copy.sending;
    try {
      // Netlify Forms receives multipart data; the browser supplies its boundary.
      const response = await fetch('/project-checkin-submit', { method: 'POST', body: data });
      if (!response.ok) throw new Error('submission');
      status.textContent = copy.success(reference);
      status.dataset.result = 'success';
      form.reset();
      referenceField.value = newReference();
      businessName.value = names[businessInput.value] || '';
      updateStage();
    } catch (_) {
      status.textContent = `${copy.fail} ${es ? 'Referencia' : 'Reference'}: ${reference}`;
      status.dataset.result = 'error';
    } finally {
      submit.disabled = false;
      submit.textContent = copy.submit;
    }
  });
})();
