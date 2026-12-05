<?php
// Laboratory 7: requestor (student/alumni) endpoints.
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/RequestRepository.php';

$user = Auth::requireRole('student');
$db = Database::get();
$repo = new RequestRepository();
$action = $_GET['action'] ?? '';

/** Part 4: Monday-Thursday, 8:00 AM-5:00 PM (server time, Asia/Manila). */
function scheduleInfo(): array
{
    $now = new DateTime();
    $day = (int)$now->format('N');
    $t = $now->format('H:i');
    $open = in_array($day, OPEN_DAYS, true) && $t >= OPEN_START && $t < OPEN_END;

    $next = (clone $now)->setTime((int)substr(OPEN_START, 0, 2), (int)substr(OPEN_START, 3, 2));
    if (!(in_array($day, OPEN_DAYS, true) && $t < OPEN_START)) {
        do { $next->modify('+1 day'); } while (!in_array((int)$next->format('N'), OPEN_DAYS, true));
    }
    return [
        'open' => $open,
        'next_open' => $next->format('l, F j, Y') . ' | ' . str_replace(['AM', 'PM'], ['A.M.', 'P.M.'], $next->format('g:i A')),
    ];
}

function profile(PDO $db, int $userid): array
{
    $s = $db->prepare('SELECT idno, fullname, yeargraduated, programcode FROM userinfo WHERE userid = ?');
    $s->execute([$userid]);
    return $s->fetch() ?: [];
}

switch ($action) {

    // Everything the page needs on load (also used for polling the status panel).
    case 'bootstrap': {
        $latest = $repo->latestForUser($user['userid']);
        Http::send(['ok' => true, 'email' => $user['email'], 'schedule' => scheduleInfo(),
                    'profile' => profile($db, $user['userid']), 'request' => $latest]);
    }

    // Panel 3 and 4: purposes with their documents and fees.
    case 'types': {
        $docs = [];
        foreach ($db->query('SELECT docid, document, fee FROM credentials_doc ORDER BY docid') as $d) {
            $docs[(int)$d['docid']] = ['docid' => (int)$d['docid'], 'document' => $d['document'], 'fee' => (float)$d['fee']];
        }
        $types = [];
        $q = $db->query('SELECT t.typeid, t.typename, td.credentials_docs
                           FROM credentials_request_type t
                      LEFT JOIN credentials_request_type_doc td ON td.typeid = t.typeid ORDER BY t.typeid');
        foreach ($q as $t) {
            $ids = array_unique(array_map('intval', array_filter(explode(',', (string)$t['credentials_docs']))));
            sort($ids);
            $types[] = ['typeid' => (int)$t['typeid'], 'typename' => $t['typename'],
                        'documents' => array_values(array_filter(array_map(fn($i) => $docs[$i] ?? null, $ids)))];
        }
        Http::send(['ok' => true, 'types' => $types]);
    }

    case 'submit': {
        $in = Http::body();
        if (!scheduleInfo()['open']) Http::fail('Online requests are closed right now.', 403);

        $latest = $repo->latestForUser($user['userid']);
        if ($latest && $latest['status'] !== 'claimed') Http::fail('You still have an unclaimed request.', 409);

        $p = profile($db, $user['userid']);
        $info = [
            'idno' => trim((string)($in['idno'] ?? '')), 'fullname' => $p['fullname'] ?? '',
            'mobileno' => trim((string)($in['mobileno'] ?? '')), 'messengername' => trim((string)($in['messengername'] ?? '')),
            'yeargraduated' => trim((string)($in['yeargraduated'] ?? '')), 'programcode' => trim((string)($in['programcode'] ?? '')),
        ];
        $e = [];
        if (strlen($info['idno']) !== 9)                        $e['idno'] = 'ID number must be 9 characters.';
        if (!preg_match('/^\d{11}$/', $info['mobileno']))       $e['mobileno'] = 'Mobile number must be 11 digits.';
        if ($info['messengername'] === '')                      $e['messengername'] = 'Messenger name is required.';
        if (!preg_match('/^\d{4}$/', $info['yeargraduated']))   $e['yeargraduated'] = 'Year graduated must be 4 digits.';
        if ($info['programcode'] === '')                        $e['programcode'] = 'Program is required.';
        if (empty($in['consent']))                              $e['consent'] = 'You must give your consent.';
        if ($e) Http::fail('Please check your information.', 422, $e);

        // Re-check every chosen document against the database; fees always come from credentials_doc.
        $selection = [];
        $purposes = $in['purposes'] ?? [];
        if (!is_array($purposes) || !$purposes) Http::fail('Select at least one purpose.', 422);
        foreach ($purposes as $pu) {
            $typeid = (int)($pu['typeid'] ?? 0);
            $s = $db->prepare('SELECT credentials_docs FROM credentials_request_type_doc WHERE typeid = ?');
            $s->execute([$typeid]);
            $row = $s->fetch();
            if (!$row) Http::fail('Invalid purpose.', 422);
            $allowed = array_map('intval', explode(',', $row['credentials_docs']));
            $chosen = array_unique(array_map('intval', $pu['docids'] ?? []));
            if (!$chosen || array_diff($chosen, $allowed)) Http::fail('Select valid documents for every purpose.', 422);
            $fees = $db->prepare('SELECT fee FROM credentials_doc WHERE docid = ?');
            foreach ($chosen as $docid) {
                $fees->execute([$docid]);
                $selection[$typeid][$docid] = (float)$fees->fetchColumn();
            }
        }
        $id = $repo->create($user['userid'], $info, trim((string)($in['comments'] ?? '')), $selection);
        Http::send(['ok' => true, 'request' => $repo->find($id)]);
    }

    default:
        Http::fail('Unknown action.', 404);
}
