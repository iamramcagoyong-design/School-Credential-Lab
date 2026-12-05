<?php
// Laboratory 6: registration and login endpoints.
require_once __DIR__ . '/helpers.php';

$action = $_GET['action'] ?? '';
$db = Database::get();

switch ($action) {

    case 'register': {
        $in = Http::body();
        $f = fn($k) => trim((string)($in[$k] ?? ''));
        $email = $f('emailaddress'); $password = (string)($in['password'] ?? '');
        $confirm = (string)($in['confirmpassword'] ?? '');
        $idno = $f('idno'); $fullname = $f('fullname'); $bdate = $f('bdate');
        $year = $f('yeargraduated'); $program = strtoupper($f('programcode'));

        // ---- Validation ----
        $e = [];
        if ($idno === '')     $e['idno'] = 'ID number is required.';
        if ($fullname === '') $e['fullname'] = 'Full name is required.';
        if ($program === '')  $e['programcode'] = 'Program is required.';
        if ($email === '')                                    $e['emailaddress'] = 'Email address is required.';
        elseif (!filter_var($email, FILTER_VALIDATE_EMAIL))   $e['emailaddress'] = 'Enter a valid email address.';
        if ($bdate === '') $e['bdate'] = 'Birth date is required.';
        else {
            $d = DateTime::createFromFormat('Y-m-d', $bdate);
            if (!$d || $d->format('Y-m-d') !== $bdate || $d > new DateTime()) $e['bdate'] = 'Enter a valid birth date.';
        }
        if ($year === '') $e['yeargraduated'] = 'Year graduated is required.';
        elseif (!preg_match('/^\d{4}$/', $year)) $e['yeargraduated'] = 'Year graduated must be exactly 4 digits.';
        if ($password === '') $e['password'] = 'Password is required.';
        elseif (strlen($password) < 8) $e['password'] = 'Password must be at least 8 characters.';
        if ($confirm !== $password) $e['confirmpassword'] = 'Passwords do not match.';

        // ---- Verification (duplicates) ----
        if (!isset($e['emailaddress'])) {
            $s = $db->prepare('SELECT 1 FROM user WHERE emailaddress = ?'); $s->execute([$email]);
            if ($s->fetch()) $e['emailaddress'] = 'This email address is already registered.';
        }
        if (!isset($e['idno'])) {
            $s = $db->prepare('SELECT 1 FROM userinfo WHERE idno = ?'); $s->execute([$idno]);
            if ($s->fetch()) $e['idno'] = 'This ID number is already registered.';
        }
        if ($e) Http::fail('Please fix the highlighted fields.', 422, $e);

        // ---- Save: user first, then userinfo with the generated userid ----
        $db->beginTransaction();
        try {
            $db->prepare('INSERT INTO user (emailaddress, password, status) VALUES (?, ?, 1)')
               ->execute([$email, password_hash($password, PASSWORD_DEFAULT)]);
            $userid = (int)$db->lastInsertId();
            $db->prepare('INSERT INTO userinfo (userid, idno, fullname, bdate, yeargraduated, programcode)
                          VALUES (?, ?, ?, ?, ?, ?)')
               ->execute([$userid, $idno, $fullname, $bdate, $year, $program]);
            $db->commit();
        } catch (Throwable $ex) { $db->rollBack(); throw $ex; }

        Http::send(['ok' => true, 'message' => 'Your account has been created. You can now log in.']);
    }

    case 'login': {
        $in = Http::body();
        $email = trim((string)($in['emailaddress'] ?? '')); $password = (string)($in['password'] ?? '');
        if ($email === '' || $password === '') Http::fail('Enter your email address and password.', 422);

        $s = $db->prepare('SELECT userid, emailaddress, password FROM user WHERE emailaddress = ? AND status = 1');
        $s->execute([$email]);
        $row = $s->fetch();
        if (!$row || !password_verify($password, (string)$row['password'])) {
            Http::fail('Incorrect email address or password.', 401);
        }
        session_regenerate_id(true);
        $role = Auth::isRegistrarEmail($row['emailaddress']) ? 'registrar' : 'student';
        $_SESSION['userid'] = (int)$row['userid'];
        $_SESSION['email']  = $row['emailaddress'];
        $_SESSION['role']   = $role;
        Http::send(['ok' => true, 'redirect' => $role === 'registrar' ? 'registrar.html' : 'credentials_request_form.html']);
    }

    case 'logout':
        $_SESSION = []; session_destroy();
        Http::send(['ok' => true]);

    case 'me':
        $u = Auth::user();
        $u ? Http::send(['ok' => true, 'user' => $u]) : Http::fail('Not logged in.', 401);

    default:
        Http::fail('Unknown action.', 404);
}
