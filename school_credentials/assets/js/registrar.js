// Laboratory 8: registrar module. One generic tab renderer, configured per status.
const TABS = [
  { status: 'pending',    label: 'Incoming Requests',   icon: 'bi-inbox' },
  { status: 'processing', label: 'Processing Requests', icon: 'bi-clock' },
  { status: 'scheduled',  label: 'Scheduled Requests',  icon: 'bi-calendar-event' },
  { status: 'claimed',    label: 'Claimed Requests',    icon: 'bi-check-circle' }
];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const rowsCache = {};

function buildTabs() {
  TABS.forEach((t, i) => {
    $('#tabs').append(`<li class="nav-item"><button class="nav-link ${i ? '' : 'active'}" data-bs-toggle="pill" data-bs-target="#pane-${t.status}" type="button">
      <i class="bi ${t.icon}"></i> ${t.label} <span class="badge rounded-pill" id="count-${t.status}">0</span></button></li>`);
    $('#panes').append(`<div class="tab-pane fade ${i ? '' : 'show active'}" id="pane-${t.status}">
      <div class="row g-3"><div class="col-lg-7">
        <input class="form-control form-control-sm mb-2 search" data-status="${t.status}" placeholder="Search by ID number, full name, or program code">
        <div class="small text-muted mb-2" id="showing-${t.status}"></div>
        <div class="table-responsive"><table class="table table-hover align-middle req-table small">
          <thead><tr><th>ID NUMBER</th><th>FULL NAME</th><th>PROGRAM</th><th>DATE REQUESTED</th><th>STATUS</th><th>ACTION</th></tr></thead>
          <tbody id="body-${t.status}"></tbody></table></div></div>
        <div class="col-lg-5" id="detail-${t.status}"><div class="empty">Select a request to see its details.</div></div></div></div>`);
  });
}

function refreshCounts() {
  return api('registrar.php', 'counts').then(r => TABS.forEach(t => $(`#count-${t.status}`).text(r.counts[t.status])));
}

function loadList(status, keepSelected) {
  return api('registrar.php', 'list', { query: '&status=' + status }).then(r => {
    rowsCache[status] = r.rows; drawRows(status, $(`.search[data-status=${status}]`).val(), keepSelected);
  });
}

function drawRows(status, q = '', selectedId) {
  q = (q || '').toLowerCase();
  const rows = (rowsCache[status] || []).filter(r => [r.idno, r.fullname, r.programcode].join(' ').toLowerCase().includes(q));
  $(`#showing-${status}`).text(`Showing ${rows.length} of ${(rowsCache[status] || []).length} ${status} requests · oldest request first`);
  $(`#body-${status}`).html(rows.length ? rows.map(r => `<tr data-id="${r.requestedid}" class="${r.requestedid == selectedId ? 'sel' : ''}">
    <td class="fw-bold">${esc(r.idno)}</td><td>${esc(r.fullname)}</td><td><span class="badge text-bg-light">${esc(r.programcode)}</span></td>
    <td>${esc(r.daterequested_fmt)}</td><td><span class="pill s-${r.status}">${r.status}</span></td>
    <td><i class="bi bi-eye"></i></td></tr>`).join('') : '<tr><td colspan="6" class="empty">No requests found.</td></tr>');
}

function showDetail(status, id) {
  api('registrar.php', 'detail', { query: '&id=' + id }).then(({ request: r }) => {
    const kv = (l, v) => `<div class="kv mb-2"><small>${l}</small><div>${esc(v) || '—'}</div></div>`;
    const sched = (r.scheduleddate_fmt && ['scheduled', 'claimed'].includes(r.status)) ? `<div class="sched-box mt-2">
      <small><i class="bi bi-calendar-event"></i> Claiming Schedule</small><div class="fw-bold">${esc(r.scheduleddate_fmt)}</div>
      <small>Administrative Remarks</small><div class="fw-bold">${esc(r.remarks) || 'None'}</div></div>` : '';
    const claimed = r.status === 'claimed' ? `<div class="claim-box mt-2"><small>Date Claimed</small><div class="fw-bold">${esc(r.claimeddate_fmt)}</div></div>` : '';
    const count = r.purposes.reduce((n, p) => n + p.documents.length, 0);
    const purposes = r.purposes.map(p => `<div class="doc-group py-2"><h3><i class="bi bi-tag"></i> ${esc(p.typename)}</h3>
      ${p.documents.map(d => `<div class="doc-row"><span>${esc(d.document)}</span><span class="fee">${peso(d.fee)}</span></div>`).join('')}</div>`).join('');
    const opts = r.allowed.map(s => `<option value="${s}">${cap(s)}</option>`).join('');

    $(`#detail-${status}`).html(`<div class="detail-card">
      <div class="d-flex justify-content-between"><div><b class="text-primary"><i class="bi bi-file-text"></i> ${esc(r.reference)}</b>
        <div class="small text-muted">Submitted: ${esc(r.daterequested_fmt)}</div></div><span class="pill s-${r.status} align-self-start">${r.status}</span></div>
      <div class="sec-h">REQUESTOR INFORMATION</div>
      <div class="row"><div class="col-6">${kv('Full Name', r.fullname)}${kv('Mobile Number', r.mobileno)}</div>
        <div class="col-6">${kv('ID Number', r.idno)}${kv('Messenger Account', r.messengername)}</div></div>
      <div class="sec-h">GRADUATE INFORMATION</div>
      <div class="row"><div class="col-6">${kv('Program', r.programcode)}</div><div class="col-6">${kv('Graduation Year', r.yeargraduated)}</div></div>
      ${sched}${claimed}
      ${kv('Requestor Comments / Remarks', r.comments)}
      <div class="sec-h d-flex justify-content-between">PURPOSES &amp; REQUESTED DOCUMENTS <span class="badge text-bg-light">${count} DOCUMENTS</span></div>
      ${purposes}
      <div class="d-flex justify-content-between fw-bold small mb-2"><span>Total Amount Payable:</span><span class="text-primary fs-6">${peso(r.total)}</span></div>
      <div class="fee-note mb-3">Document fees must be paid before claiming the requested credentials. Payment is verified and settled upon physical claiming.</div>
      <form class="statusForm" data-id="${r.requestedid}" data-status="${status}" novalidate>
        <label class="form-label">Manage Request Status</label>
        <select class="form-select form-select-sm mb-2 newStatus" name="status">${opts}</select>
        <div class="schedFields d-none">
          <label class="form-label">Claiming Date &amp; Time <span class="text-danger">*</span></label>
          <input type="datetime-local" class="form-control form-control-sm" name="scheduleddate"><div class="text-danger small errSched"></div>
          <label class="form-label mt-2">Administrative Remarks</label>
          <textarea class="form-control form-control-sm" name="remarks" rows="2" placeholder="Enter claiming instructions or administrative remarks..."></textarea>
        </div>
        <button class="btn btn-navy w-100 mt-3" type="submit"><i class="bi bi-check2"></i> Update Status</button>
      </form></div>`);
    $(`#detail-${status} .newStatus`).trigger('change');
  });
}

/* ---------- events ---------- */
$(document)
  .on('click', '.req-table tbody tr[data-id]', function () {
    const status = $(this).closest('.tab-pane').attr('id').replace('pane-', '');
    $(this).addClass('sel').siblings().removeClass('sel');
    showDetail(status, $(this).data('id'));
  })
  .on('input', '.search', function () { drawRows($(this).data('status'), this.value); })
  .on('change', '.newStatus', function () {       // Figure 3: show schedule fields only for "Scheduled"
    $(this).closest('form').find('.schedFields').toggleClass('d-none', this.value !== 'scheduled');
  })
  .on('submit', '.statusForm', function (e) {
    e.preventDefault();
    const $f = $(this), status = $f.data('status'), body = {
      requestedid: $f.data('id'), status: $f.find('[name=status]').val(),
      scheduleddate: $f.find('[name=scheduleddate]').val(), remarks: $f.find('[name=remarks]').val().trim()
    };
    $f.find('.errSched').text('');
    if (body.status === 'scheduled' && !body.scheduleddate) return $f.find('.errSched').text('Claiming date and time is required.');
    api('registrar.php', 'update', { method: 'POST', data: body }).then(r => {
      $('#detail-' + status).html('<div class="empty">Select a request to see its details.</div>');
      toast(r.message);
      return $.when(refreshCounts(), ...TABS.map(t => loadList(t.status)));
    }).catch(r => toast(r.message || 'Update failed.'));
  });

function toast(msg) { $('#toast .toast-body').text(msg); bootstrap.Toast.getOrCreateInstance('#toast').show(); }

$(() => {
  buildTabs();
  api('auth.php', 'me').then(() => { refreshCounts(); TABS.forEach(t => loadList(t.status)); });
});
