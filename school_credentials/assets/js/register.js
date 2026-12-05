// Client-side validation mirrors api/auth.php; the server repeats every check and also verifies duplicates.
function validateRegistration(d) {
  const e = {};
  ['idno', 'fullname', 'programcode'].forEach(k => { if (!d[k]) e[k] = 'This field is required.'; });
  if (!d.emailaddress) e.emailaddress = 'Email address is required.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.emailaddress)) e.emailaddress = 'Enter a valid email address.';
  if (!d.bdate) e.bdate = 'Birth date is required.';
  else if (isNaN(Date.parse(d.bdate)) || new Date(d.bdate) > new Date()) e.bdate = 'Enter a valid birth date.';
  if (!d.yeargraduated) e.yeargraduated = 'Year graduated is required.';
  else if (!/^\d{4}$/.test(d.yeargraduated)) e.yeargraduated = 'Year graduated must be exactly 4 digits.';
  if (!d.password) e.password = 'Password is required.';
  else if (d.password.length < 8) e.password = 'Password must be at least 8 characters.';
  if (d.confirmpassword !== d.password) e.confirmpassword = 'Passwords do not match.';
  return e;
}

$('#yeargraduated').on('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 4); });

$('#regForm').on('submit', function (e) {
  e.preventDefault();
  const data = {};
  $(this).serializeArray().forEach(f => data[f.name] = f.name.includes('password') ? f.value : f.value.trim());
  const errs = validateRegistration(data);
  showFieldErrors(this, errs);
  $('#regAlert').addClass('d-none');
  if (Object.keys(errs).length) return;           // nothing is saved until every check passes

  const $btn = $(this).find('button[type=submit]').prop('disabled', true);
  api('auth.php', 'register', { method: 'POST', data })
    .then(r => {
      $('#regAlert').attr('class', 'alert alert-success py-2').text(r.message + ' Redirecting to login…');
      this.reset(); setTimeout(() => location.href = 'index.html', 1800);
    })
    .catch(r => {
      showFieldErrors(this, r.errors);
      $('#regAlert').attr('class', 'alert alert-danger py-2').text(r.message);
      $btn.prop('disabled', false);
    });
});
