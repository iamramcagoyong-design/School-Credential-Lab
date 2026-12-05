// Shared helpers used by every page.
const API = 'api/';

function api(file, action, { method = 'GET', data = null, query = '' } = {}) {
  return $.ajax({
    url: `${API}${file}?action=${action}${query}`, method,
    contentType: 'application/json', dataType: 'json',
    data: data ? JSON.stringify(data) : undefined
  }).catch(xhr => {
    const body = xhr.responseJSON || { message: 'Cannot reach the server.' };
    if (xhr.status === 401 && !location.pathname.endsWith('index.html')) location.href = 'index.html';
    return $.Deferred().reject(body).promise();
  });
}

const peso = n => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => $('<div>').text(s ?? '').html();

function showFieldErrors(form, errors) {
  $(form).find('.is-invalid').removeClass('is-invalid');
  $(form).find('.invalid-feedback').text('');
  Object.entries(errors || {}).forEach(([name, msg]) => {
    const $f = $(form).find(`[name="${name}"]`).addClass('is-invalid');
    $f.closest('.field').find('.invalid-feedback').text(msg);
  });
}

function logout() { api('auth.php', 'logout', { method: 'POST' }).always(() => location.href = 'index.html'); }
