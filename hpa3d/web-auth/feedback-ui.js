const COPY = {
 fa: {
  access: 'نظرات و پیشنهادها', inbox: 'صندوق نظرات', eyebrow: 'SKY THETA TEAM / FEEDBACK',
  title: 'نظر شما دربارهٔ پروژه', lead: 'انتقاد، پیشنهاد یا سؤال خود را برای مدیر پروژه بفرستید.',
  messenger: 'راه ارتباطی', telegram: 'تلگرام', bale: 'بله', contact: 'شناسهٔ شما',
  contactHint: 'شناسهٔ تلگرام یا بله؛ برای مثال @username. شمارهٔ تلفن لازم نیست.',
  category: 'نوع پیام', criticism: 'انتقاد', suggestion: 'پیشنهاد', question: 'سؤال',
  message: 'متن پیام', placeholder: 'دربارهٔ کدام بخش نظر یا سؤال دارید؟',
  privacy: 'شناسه و پیام شما فقط در صندوق مدیر نمایش داده می‌شود. هیچ پیامی به‌صورت خودکار در تلگرام یا بله ارسال نمی‌شود.',
  draft: 'بستن این پنجره متن واردشده را پاک نمی‌کند؛ با ترک یا بارگذاری دوبارهٔ صفحه، پیش‌نویس از بین می‌رود.',
  send: 'ارسال برای مدیر', sending: 'در حال ارسال…', close: 'بستن', another: 'ارسال پیام دیگر',
  success: 'پیام شما ثبت شد و در صندوق مدیر قابل مشاهده است.', reference: 'شمارهٔ پیگیری',
  invalid: 'شناسه و متن پیام را بررسی کنید. متن پیام باید بین ۵ تا ۳۰۰۰ نویسه باشد.',
  contactInvalid: 'شناسه باید با حرف انگلیسی شروع شود و ۳ تا ۳۲ حرف، عدد یا زیرخط داشته باشد؛ @ در ابتدا اختیاری است.',
  messageInvalid: 'متن پیام باید پس از حذف فاصله‌های ابتدا و انتها، بین ۵ تا ۳۰۰۰ نویسه باشد.',
  network: 'اتصال برقرار نشد. پیام شما حفظ شده است؛ دوباره ارسال کنید.',
  server: 'ثبت پیام انجام نشد. متن شما حفظ شده است؛ کمی بعد دوباره تلاش کنید.',
  expired: 'نشست شما پایان یافته است. پیش از ورود دوباره، متن پیام را برای خود کپی کنید.',
  signIn: 'ورود دوباره', limited: 'تعداد درخواست‌ها زیاد است. پس از {seconds} ثانیه دوباره تلاش کنید.',
  wait: 'ارسال دوباره تا {seconds} ثانیهٔ دیگر', count: '{count} از ۳۰۰۰ نویسه',
  retryReady: 'اکنون می‌توانید پیام حفظ‌شده را دوباره ارسال کنید.',
 },
 en: {
  access: 'Feedback', inbox: 'Feedback inbox', eyebrow: 'SKY THETA TEAM / FEEDBACK',
  title: 'Share your project feedback', lead: 'Send a criticism, suggestion or question to the project administrator.',
  messenger: 'Contact platform', telegram: 'Telegram', bale: 'Bale', contact: 'Your username',
  contactHint: 'Your Telegram or Bale handle, for example @username. No phone number is required.',
  category: 'Message type', criticism: 'Criticism', suggestion: 'Suggestion', question: 'Question',
  message: 'Message', placeholder: 'Which part would you like to comment on or ask about?',
  privacy: 'Your handle and message are visible only in the administrator’s inbox. No Telegram or Bale message is sent automatically.',
  draft: 'Closing this window keeps your draft. Leaving or reloading this page clears it.',
  send: 'Send to administrator', sending: 'Sending…', close: 'Close', another: 'Send another message',
  success: 'Your message has been saved and is available in the administrator’s inbox.', reference: 'Reference number',
  invalid: 'Check your handle and message. The message must contain 5–3,000 characters.',
  contactInvalid: 'Use a 3–32 character handle starting with an English letter, followed by letters, numbers or underscores; an initial @ is optional.',
  messageInvalid: 'The message must contain 5–3,000 characters after trimming spaces.',
  network: 'Could not connect. Your message is still here; please retry.',
  server: 'Your message could not be saved. Your draft is still here; please try again shortly.',
  expired: 'Your session has expired. Copy your message before signing in again.',
  signIn: 'Sign in again', limited: 'Too many requests. Please retry in {seconds} seconds.',
  wait: 'Retry in {seconds} seconds', count: '{count} / 3,000 characters',
  retryReady: 'You can now retry sending your saved message.',
 },
};

export function installFeedback(user) {
 if (document.getElementById('hpa-feedback-dialog')) return;
 const language = () => document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'fa';
 const host = document.querySelector('.header-actions') || document.querySelector('header') || document.body;
 const access = document.createElement('div');
 access.className = 'hpa-feedback-access';
 access.setAttribute('data-no-translate', '');
 const opener = document.createElement('button');
 opener.type = 'button'; opener.className = 'hpa-feedback-launch';
 opener.setAttribute('aria-haspopup', 'dialog'); opener.setAttribute('aria-controls', 'hpa-feedback-dialog');
 access.append(opener);
 const inbox = user.role === 'admin' ? document.createElement('a') : null;
 if (inbox) { inbox.className = 'hpa-feedback-inbox'; access.append(inbox); }
 host.append(access);

 const dialog = document.createElement('dialog');
 dialog.id = 'hpa-feedback-dialog'; dialog.className = 'hpa-feedback-dialog';
 dialog.setAttribute('data-no-translate', ''); dialog.setAttribute('aria-labelledby', 'hpa-feedback-title');
 dialog.setAttribute('aria-describedby', 'hpa-feedback-lead');
 // Only static markup is inserted. Contact details, messages and server responses never enter HTML.
 dialog.innerHTML = `<div class="hpa-feedback-eyebrow" data-feedback-copy="eyebrow" dir="ltr"></div>
 <h2 id="hpa-feedback-title" tabindex="-1" data-feedback-copy="title"></h2>
 <p id="hpa-feedback-lead" class="hpa-feedback-lead" data-feedback-copy="lead"></p>
 <form class="hpa-feedback-form" novalidate>
  <fieldset class="hpa-feedback-fields">
   <div class="hpa-feedback-row">
    <div class="hpa-feedback-field"><label for="hpa-feedback-messenger" data-feedback-copy="messenger"></label>
     <select id="hpa-feedback-messenger" name="messenger" required><option value="telegram" data-feedback-copy="telegram"></option><option value="bale" data-feedback-copy="bale"></option></select></div>
    <div class="hpa-feedback-field"><label for="hpa-feedback-contact" data-feedback-copy="contact"></label>
     <input id="hpa-feedback-contact" name="contact" type="text" dir="ltr" required minlength="3" maxlength="33" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="@username" aria-describedby="hpa-feedback-contact-hint"></div>
   </div>
   <p id="hpa-feedback-contact-hint" class="hpa-feedback-hint" data-feedback-copy="contactHint"></p>
   <div class="hpa-feedback-field"><label for="hpa-feedback-category" data-feedback-copy="category"></label>
    <select id="hpa-feedback-category" name="category" required><option value="suggestion" data-feedback-copy="suggestion"></option><option value="criticism" data-feedback-copy="criticism"></option><option value="question" data-feedback-copy="question"></option></select></div>
   <div class="hpa-feedback-field"><label for="hpa-feedback-message" data-feedback-copy="message"></label>
    <textarea id="hpa-feedback-message" name="message" rows="6" required minlength="5" maxlength="3000" aria-describedby="hpa-feedback-count"></textarea>
    <span id="hpa-feedback-count" class="hpa-feedback-count"></span></div>
  </fieldset>
  <p class="hpa-feedback-privacy" data-feedback-copy="privacy"></p>
  <p class="hpa-feedback-draft" data-feedback-copy="draft"></p>
  <div class="hpa-feedback-status" role="status" aria-live="polite" aria-atomic="true" hidden></div>
  <a class="hpa-feedback-signin" hidden data-feedback-copy="signIn"></a>
  <div class="hpa-feedback-actions"><button class="hpa-feedback-submit" type="submit"></button><button class="hpa-feedback-another" type="button" hidden data-feedback-copy="another"></button><button class="hpa-feedback-close" type="button" data-feedback-copy="close"></button></div>
 </form>`;
 document.body.append(dialog);
 const form = dialog.querySelector('form'), fields = dialog.querySelector('fieldset');
 const messenger = form.elements.namedItem('messenger'), contact = form.elements.namedItem('contact');
 const category = form.elements.namedItem('category'), message = form.elements.namedItem('message');
 const submit = dialog.querySelector('.hpa-feedback-submit'), close = dialog.querySelector('.hpa-feedback-close');
 const another = dialog.querySelector('.hpa-feedback-another'), status = dialog.querySelector('.hpa-feedback-status');
 const signIn = dialog.querySelector('.hpa-feedback-signin'), draft = dialog.querySelector('.hpa-feedback-draft');
 signIn.href = '/login?next=' + encodeURIComponent(location.pathname + location.search);
 let pending = false, successId = '', statusKey = '', retryAt = 0, retryTimer = null;
 let attemptSignature = '', submissionId = '';
 const remaining = () => Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
 const hasDraft = () => !successId && Boolean(contact.value.trim() || message.value.trim());
 function render() {
  const lang = language(), copy = COPY[lang], seconds = remaining();
  access.lang = lang; access.dir = lang === 'en' ? 'ltr' : 'rtl';
  dialog.lang = lang; dialog.dir = access.dir;
  opener.textContent = copy.access;
  if (inbox) { inbox.textContent = copy.inbox; inbox.href = '/admin/feedback?lang=' + lang; }
  for (const node of dialog.querySelectorAll('[data-feedback-copy]')) node.textContent = copy[node.dataset.feedbackCopy];
  message.placeholder = copy.placeholder;
  dialog.querySelector('#hpa-feedback-count').textContent = copy.count.replace('{count}', message.value.length.toLocaleString(lang));
  fields.disabled = pending || Boolean(successId);
  form.setAttribute('aria-busy', String(pending));
  close.disabled = pending; submit.disabled = pending || seconds > 0 || statusKey === 'expired';
  submit.hidden = Boolean(successId); another.hidden = !successId; draft.hidden = Boolean(successId);
  submit.textContent = pending ? copy.sending : seconds > 0 ? copy.wait.replace('{seconds}', seconds.toLocaleString(lang)) : copy.send;
  status.hidden = !statusKey && !successId;
  status.dataset.kind = successId ? 'success' : 'error';
  signIn.hidden = statusKey !== 'expired';
  status.replaceChildren();
  if (successId) {
   const text = document.createElement('p'); text.textContent = copy.success;
   const ref = document.createElement('p'); ref.textContent = copy.reference + ': ';
   const code = document.createElement('bdi'); code.dir = 'ltr'; code.textContent = successId;
   ref.append(code); status.append(text, ref);
  } else if (statusKey) status.textContent = copy[statusKey].replace('{seconds}', seconds.toLocaleString(lang));
 }
 function updateValidity() {
  const copy = COPY[language()];
  contact.setCustomValidity(contact.value.trim() && !/^@?[A-Za-z][A-Za-z0-9_]{2,31}$/.test(contact.value.trim()) ? copy.contactInvalid : '');
  const length = message.value.trim().length;
  message.setCustomValidity(message.value && (length < 5 || length > 3000) ? copy.messageInvalid : '');
 }
 function closeDialog() { if (!pending) { dialog.close(); opener.focus(); } }
 opener.addEventListener('click', () => { render(); if (!dialog.open) dialog.showModal(); dialog.querySelector('h2').focus(); });
 close.addEventListener('click', closeDialog);
 dialog.addEventListener('cancel', event => { event.preventDefault(); closeDialog(); });
 // Keep model shortcuts (including E, R and ?) from running while someone types feedback.
 dialog.addEventListener('keydown', event => event.stopPropagation());
 dialog.addEventListener('keyup', event => event.stopPropagation());
 // Backdrop clicks deliberately do not close the dialog; drafts stay in these same input nodes.
 form.addEventListener('input', () => { updateValidity(); render(); });
 another.addEventListener('click', () => {
  successId = ''; statusKey = ''; submissionId = ''; attemptSignature = ''; message.value = '';
  updateValidity(); render(); message.focus();
 });
 form.addEventListener('submit', async event => {
  event.preventDefault();
  if (pending || successId || remaining() || statusKey === 'expired') return;
  updateValidity();
  if (!form.reportValidity()) return;
  const values = { messenger: messenger.value, contact: contact.value.trim(), category: category.value, message: message.value.trim(), page: location.pathname };
  const signature = JSON.stringify(values);
  if (signature !== attemptSignature || !submissionId) { submissionId = crypto.randomUUID(); attemptSignature = signature; }
  pending = true; statusKey = ''; render();
  const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 20000);
  try {
   const response = await fetch('/auth/feedback', {
    method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: new URLSearchParams({ csrf: user.csrf, submissionId, ...values }),
   });
   const result = await response.json().catch(() => ({}));
   if (response.ok && result.ok && typeof result.id === 'string') { successId = result.id; statusKey = ''; }
   else if (response.status === 401 || response.status === 403) statusKey = 'expired';
   else if (response.status === 400) statusKey = 'invalid';
   else if (response.status === 429) {
    const after = response.headers.get('Retry-After');
    const seconds = /^\d+$/.test(after || '') ? Number(after) : Math.ceil((Date.parse(after) - Date.now()) / 1000);
    retryAt = Date.now() + Math.max(1, Math.min(86400, Number.isFinite(seconds) ? seconds : 60)) * 1000;
    statusKey = 'limited'; clearInterval(retryTimer);
    retryTimer = setInterval(() => { if (!remaining()) { clearInterval(retryTimer); retryTimer = null; statusKey = 'retryReady'; } render(); }, 1000);
   } else statusKey = 'server';
  } catch { statusKey = 'network'; }
  finally { clearTimeout(timeout); pending = false; render(); }
 });
 addEventListener('beforeunload', event => { if (pending || hasDraft()) { event.preventDefault(); event.returnValue = ''; } });
 new MutationObserver(() => { updateValidity(); render(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
 render();
 return dialog;
}
