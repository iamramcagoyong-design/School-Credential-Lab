// Laboratory 7: multi-panel request form + status panel.
const state = { profile: {}, schedule: {}, types: [], step: 0, data: {}, selected: [], docs: {}, poll: null };
const STEPS = ['reminders', 'info', 'purpose', 'documents', 'consent'];

const STATUS_INFO = {
  pending:    { icon: 'bi-clock', text: 'Request has been submitted and is awaiting processing.' },
  processing: { icon: 'bi-gear', text: 'Registrar is currently preparing the requested credentials.' },
  scheduled:  { icon: 'bi-calendar-event', text: 'Claiming date and time have been confirmed.' },
  claimed:    { icon: 'bi-check-circle', text: 'Credentials have been successfully received by the user.' }
};

const title = (icon, h, sub) => `<div class="panel-title"><div class="ico"><i class="bi ${icon}"></i></div><div><h2>${h}</h2>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
const render = html => { $('#loading').hide(); $('#view').html(`<div class="panel-step">${html}</div>`); };

/* ---------- entry ---------- */
function load(showForm) {
  return api('request.php', 'bootstrap').then(r => {
    state.profile = r.profile; state.schedule = r.schedule; state.request = r.request;
    const active = r.request && r.request.status !== 'claimed';
    clearInterval(state.poll);
    if (active || (r.request && !showForm)) {           // show status panel (claimed shows "Request again")
      renderStatus(r.request);
      if (active) state.poll = setInterval(refreshStatus, 15000);   // registrar updates appear automatically
    } else if (!r.schedule.open) renderClosed();
    else startForm();
  });
}
function refreshStatus() {
  api('request.php', 'bootstrap').then(r => { if (r.request) renderStatus(r.request); });
}

/* ---------- Part 4: closed panel ---------- */
function renderClosed() {
  render(`<div class="panel-card closed-card"><div class="shield"><i class="bi bi-shield-exclamation"></i></div>
    <h2 class="h6 fw-bold">TO ALL OUR CLIENTS</h2>
    <div class="text-danger fw-bold small mb-3">CLOSED FOR TODAY — ONLINE REQUESTS ARE UNAVAILABLE</div>
    <p class="small text-muted">Please be informed that our online credential request service is currently closed. We are only accepting online requests from Monday to Thursday, 8:00 A.M. to 5:00 P.M.</p>
    <div class="resume mb-3"><div class="small">NEXT ONLINE REQUESTS WILL RESUME:</div>${esc(state.schedule.next_open)}</div>
    <p class="small text-muted">Requests are accepted only during our regular office/online transaction hours. Due to the high volume of requests, daily slots may fill up quickly.</p>
    <p class="small text-muted mb-0">Thank you for your patience and understanding.</p></div>`);
}

/* ---------- Panels 1-5 ---------- */
function startForm() {
  state.step = 0; state.selected = []; state.docs = {};
  state.data = { idno: state.profile.idno || '', mobileno: '', messengername: '',
                 yeargraduated: state.profile.yeargraduated || '', programcode: state.profile.programcode || '', comments: '' };
  api('request.php', 'types').then(r => { state.types = r.types; showStep(); });
}
function nav(back, nextLabel = 'Next') {
  return `<div class="d-flex justify-content-between mt-3">
    ${back ? '<button class="btn btn-ink btn-sm" id="btnBack"><i class="bi bi-arrow-left"></i> Back</button>' : '<span></span>'}
    <button class="btn btn-navy btn-sm" id="btnNext">${nextLabel}</button></div>`;
}
function showStep() {
  const s = STEPS[state.step];
  ({ reminders, info, purpose, documents, consent })[s]();
  $('#btnBack').on('click', () => { state.step--; showStep(); });
}

function reminders() {
  const item = (cls, ic, h, p) => `<div class="reminder"><div class="ri ${cls}"><i class="bi ${ic}"></i></div><div><b>${h}</b>${p}</div></div>`;
  render(`<div class="panel-card">${title('bi-info-circle', 'Important Reminders', 'Please review before submitting your request')}
    ${item('bg-primary-subtle text-primary', 'bi-geo-alt', 'Extension Campuses', 'Students from Extension Campuses must first coordinate with their Campus Registrar/Coordinator before setting an appointment with the Main Campus Registrar to avoid delays.')}
    ${item('bg-success-subtle text-success', 'bi-calendar-check', 'Appointment Schedule', 'Wait for your appointment schedule (sent via email) before coming to the Registrar’s Office. Strictly follow your assigned schedule. Failure to appear will require you to request a new appointment.')}
    ${item('bg-warning-subtle text-warning', 'bi-clock', 'Office Hours', 'Office Hours: Monday to Thursday | 8:00 A.M. – 5:00 P.M.')}
    ${item('bg-info-subtle text-info', 'bi-exclamation-triangle', 'Transaction Availability', 'The request form and office transactions are disabled beyond office hours, weekends, and holidays.')}
    <div class="reminder text-muted mb-0">Thank you for your cooperation.</div></div>
    <div class="d-flex justify-content-end mt-3"><button class="btn btn-navy btn-sm" id="btnNext">Next <i class="bi bi-arrow-right"></i></button></div>`);
  $('#btnNext').on('click', () => { state.step++; showStep(); });
}

function info() {
  const d = state.data;
  const fld = (n, label, val, extra = '') => `<div class="col-md-6 field"><label class="form-label" for="${n}">${label}</label>
    <input class="form-control" id="${n}" name="${n}" value="${esc(val)}" ${extra}><div class="invalid-feedback"></div></div>`;
  render(`<form class="panel-card" id="infoForm" novalidate>${title('bi-person', 'Requestor Information')}
    <div class="row g-3">
      ${fld('idno', 'ID Number', d.idno, 'maxlength="9"')}
      <div class="col-md-6 field"><label class="form-label">Full Name</label><input class="form-control" value="${esc(state.profile.fullname)}" readonly></div>
      ${fld('mobileno', 'Mobile Number', d.mobileno, 'maxlength="11" inputmode="numeric" placeholder="09XXXXXXXXX"')}
      ${fld('messengername', 'Messenger Name', d.messengername)}
      ${fld('yeargraduated', 'Year Graduated', d.yeargraduated, 'maxlength="4" inputmode="numeric"')}
      ${fld('programcode', 'Program', d.programcode)}
    </div>${nav(true)}</form>`);
  $('#mobileno,#yeargraduated').on('input', function () { this.value = this.value.replace(/\D/g, ''); });
  $('#infoForm').on('submit', e => e.preventDefault());
  $('#btnNext').on('click', () => {
    const v = k => $('#' + k).val().trim(), e = {};
    if (v('idno').length !== 9) e.idno = 'ID number must be exactly 9 characters.';
    if (!/^\d{11}$/.test(v('mobileno'))) e.mobileno = 'Mobile number must be 11 digits.';
    if (!v('messengername')) e.messengername = 'Messenger name is required.';
    if (!/^\d{4}$/.test(v('yeargraduated'))) e.yeargraduated = 'Year graduated must be 4 digits.';
    if (!v('programcode')) e.programcode = 'Program is required.';
    showFieldErrors('#infoForm', e);
    if (Object.keys(e).length) return;
    ['idno', 'mobileno', 'messengername', 'yeargraduated', 'programcode'].forEach(k => state.data[k] = v(k));
    state.step++; showStep();
  });
}

function purpose() {
  render(`<div class="panel-card">${title('bi-bullseye', 'Purpose for the Request', 'Check the purpose(s) of your request (select one or more).')}
    ${state.types.map(t => `<label class="choice"><input class="form-check-input m-0" type="checkbox" value="${t.typeid}" ${state.selected.includes(t.typeid) ? 'checked' : ''}> ${esc(t.typename)}</label>`).join('')}
    <div class="text-danger small" id="err"></div></div>${nav(true)}`);
  $('#btnNext').on('click', () => {
    state.selected = $('.choice input:checked').map((_, i) => +i.value).get();
    if (!state.selected.length) return $('#err').text('Select at least one purpose to continue.');
    Object.keys(state.docs).forEach(k => { if (!state.selected.includes(+k)) delete state.docs[k]; });
    state.step++; showStep();
  });
}

function documents() {
  const groups = state.types.filter(t => state.selected.includes(t.typeid)).map(t => `
    <div class="doc-group" data-type="${t.typeid}"><h3><i class="bi bi-file-earmark-check"></i> ${esc(t.typename)}</h3>
      ${t.documents.map(d => `<label class="doc-row"><span><input class="form-check-input me-2" type="checkbox" value="${d.docid}"
        ${(state.docs[t.typeid] || []).includes(d.docid) ? 'checked' : ''}>${esc(d.document)}</span><span class="fee">${peso(d.fee)}</span></label>`).join('')}
      <div class="text-danger small err"></div></div>`).join('');
  render(`<div class="panel-card">${title('bi-files', 'Required Documents', 'Select the documents you wish to request for each selected purpose. You must select at least one document under each purpose to proceed.')}${groups}</div>${nav(true)}`);
  $('#btnNext').on('click', () => {
    let ok = true; $('.err').text('');
    $('.doc-group').each(function () {
      const ids = $(this).find('input:checked').map((_, i) => +i.value).get();
      state.docs[$(this).data('type')] = ids;
      if (!ids.length) { ok = false; $(this).find('.err').text('Select at least one document for this purpose.'); }
    });
    if (ok) { state.step++; showStep(); }
  });
}

function consent() {
  render(`<div class="panel-card">${title('bi-shield-check', 'Data Protection Clause')}
    <label class="form-label" for="comments">Questions and Comments:</label>
    <textarea class="form-control mb-3" id="comments" rows="4" placeholder="Enter any questions, clarifications, or comments...">${esc(state.data.comments)}</textarea>
    <p class="small text-muted">By completing this form, you are granting the school the consent to collect and process the information provided for the purpose of this request.</p>
    <label class="form-check"><input class="form-check-input" type="checkbox" id="consent"> <span class="small">Yes, I agree and provide my consent.</span></label></div>
    ${nav(true, '<i class="bi bi-send"></i> Submit')}`);
  $('#btnNext').prop('disabled', true).on('click', () => { state.data.comments = $('#comments').val(); $('#submitError').text(''); new bootstrap.Modal('#confirmModal').show(); });
  $('#consent').on('change', function () { $('#btnNext').prop('disabled', !this.checked); });
}

/* ---------- Part 2: submit ---------- */
$('#confirmSubmit').on('click', function () {
  const $b = $(this).prop('disabled', true);
  const payload = { ...state.data, consent: true,
    purposes: state.selected.map(id => ({ typeid: id, docids: state.docs[id] })) };
  api('request.php', 'submit', { method: 'POST', data: payload }).then(r => {
    bootstrap.Modal.getInstance('#confirmModal').hide();
    renderStatus(r.request); clearInterval(state.poll); state.poll = setInterval(refreshStatus, 15000);
  }).catch(r => $('#submitError').text(r.message + ' ' + Object.values(r.errors || {}).join(' ')))
    .always(() => $b.prop('disabled', false));
});

/* ---------- Part 3: status panels ---------- */
function renderStatus(r) {
  const info = STATUS_INFO[r.status];
  const groups = r.purposes.map(p => `<div class="doc-group"><h3>${esc(p.typename)}</h3>
    ${p.documents.map(d => `<div class="doc-row"><span>${esc(d.document)}</span><span class="fee">${peso(d.fee)}</span></div>`).join('')}</div>`).join('');
  const claiming = r.status === 'scheduled' ? `<h3 class="h6 fw-bold mt-3">Claiming Information</h3>
    <div class="sched-box"><small>SCHEDULED CLAIMING DATE AND TIME</small><div class="fw-bold">${esc(r.scheduleddate_fmt)}</div>
    ${r.remarks ? `<div class="small mt-1">${esc(r.remarks)}</div>` : ''}</div>` : '';
  render(`<div class="panel-card">${title('bi-clipboard-check', 'Credential Request Status')}
    <div class="row g-2 mb-3"><div class="col-6"><div class="meta-box"><small>REQUEST REFERENCE</small><b>${esc(r.reference)}</b></div></div>
      <div class="col-6"><div class="meta-box"><small>REQUESTED DATE</small><b>${esc(r.daterequested_fmt)}</b></div></div></div>
    <div class="status-banner s-${r.status} mb-3"><div class="si"><i class="bi ${info.icon}"></i></div>
      <div class="flex-grow-1"><small>CURRENT STATUS</small><div class="fw-bold text-capitalize">${r.status}</div><div class="small">${info.text}</div></div>
      <span class="pill">${r.status}</span></div>
    <h3 class="h6 fw-bold">Requested Purposes</h3>
    <div class="mb-3">${r.purposes.map(p => `<span class="chip"><i class="bi bi-check2"></i> ${esc(p.typename)}</span>`).join('')}</div>
    <h3 class="h6 fw-bold">Requested Credentials</h3>
    ${r.status !== 'claimed' ? '<div class="fee-note mb-2"><i class="bi bi-info-circle"></i> Please pay the required document fees before claiming your credentials.</div>' : ''}
    ${groups}<div class="text-end small">Total Amount <b class="fs-6">${peso(r.total)}</b></div>${claiming}
    ${r.status === 'claimed' ? '<div class="text-end mt-3"><button class="btn btn-navy btn-sm" id="again"><i class="bi bi-plus"></i> Request Credentials Again</button></div>' : ''}
  </div>`);
  $('#again').on('click', () => { clearInterval(state.poll); load(true); });
}

$(() => load().catch(r => { $('#loading').text(r.message || 'Something went wrong.'); }));
