(() => {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;

  const endpoint = 'https://bmolmavzl3z7cqmvhawxc5zdzy0rkzyb.lambda-url.us-east-1.on.aws/intake';
  const fields = form.querySelector('fieldset');
  const button = form.querySelector('button');
  const status = document.getElementById('contact-status');

  const unavailable = form.querySelector('[data-contact-unavailable]');
  if (typeof window.crypto?.randomUUID !== 'function' || typeof window.fetch !== 'function') {
    const secureLink = form.querySelector('[data-secure-contact]');
    if (secureLink && window.location.protocol === 'http:') {
      unavailable.hidden = true;
      secureLink.hidden = false;
    }
    return;
  }

  unavailable.hidden = true;
  let pending = false;
  let previousSubmission;
  fields.disabled = false;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (pending) return;

    const data = new FormData(form);
    const message = data.get('message').trim();
    if (!message) {
      status.textContent = form.dataset.required;
      form.elements.message.focus();
      return;
    }

    const page = form.dataset.pageContext === 'current'
      ? window.location.origin + window.location.pathname
      : form.dataset.pageContext;
    const email = data.get('email').trim();
    const payload = {
      site: form.dataset.contactForm,
      event: 'contact',
      message: page ? message + '\n\nPage: ' + page.slice(0, 140) : message,
      website: data.get('website'),
    };
    if (email) payload.email = email;

    const serialized = JSON.stringify(payload);
    if (serialized !== previousSubmission?.serialized) {
      previousSubmission = { serialized, eventId: window.crypto.randomUUID() };
    }

    pending = true;
    button.setAttribute('aria-disabled', 'true');
    form.elements.email.readOnly = true;
    form.elements.message.readOnly = true;
    status.textContent = form.dataset.sending;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
        body: JSON.stringify({ ...payload, event_id: previousSubmission.eventId }),
      });
      if (!response.ok) throw new Error('Contact request failed');
      form.reset();
      previousSubmission = undefined;
      status.textContent = form.dataset.sent;
    } catch {
      status.textContent = form.dataset.error;
    } finally {
      window.clearTimeout(timeout);
      form.elements.email.readOnly = false;
      form.elements.message.readOnly = false;
      button.removeAttribute('aria-disabled');
      pending = false;
    }
  });
})();
