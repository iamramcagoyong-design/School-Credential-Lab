<?php
// Laboratory 8: registrar management endpoints.
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/RequestRepository.php';
require_once __DIR__ . '/StatusWorkflow.php';

Auth::requireRole('registrar');
$repo = new RequestRepository();
$action = $_GET['action'] ?? '';

switch ($action) {

    case 'counts':
        Http::send(['ok' => true, 'counts' => $repo->counts()]);

    case 'list': {
        $status = $_GET['status'] ?? '';
        if (!in_array($status, StatusWorkflow::statuses(), true)) Http::fail('Invalid status.', 422);
        Http::send(['ok' => true, 'rows' => $repo->listByStatus($status)]);
    }

    case 'detail': {
        $r = $repo->find((int)($_GET['id'] ?? 0));
        if (!$r) Http::fail('Request not found.', 404);
        $r['allowed'] = StatusWorkflow::allowedFrom($r['status']);
        Http::send(['ok' => true, 'request' => $r]);
    }

    case 'update': {
        $in = Http::body();
        $id = (int)($in['requestedid'] ?? 0);
        $to = (string)($in['status'] ?? '');
        $r = $repo->find($id);
        if (!$r) Http::fail('Request not found.', 404);
        if (!StatusWorkflow::canMove($r['status'], $to)) {
            Http::fail('You cannot change a "' . $r['status'] . '" request to "' . $to . '".', 422);
        }

        $scheduled = null; $remarks = null; $claimed = null;
        if ($to === 'scheduled') {
            $raw = trim((string)($in['scheduleddate'] ?? ''));
            $d = DateTime::createFromFormat('Y-m-d\TH:i', $raw);
            if (!$d) Http::fail('Set the claiming date and time.', 422, ['scheduleddate' => 'Claiming date and time is required.']);
            $scheduled = $d->format('Y-m-d H:i:s');
            $remarks = trim((string)($in['remarks'] ?? '')) ?: null;
        } elseif ($to === 'claimed') {
            $scheduled = $r['scheduleddate'];          // keep the schedule on record
            $remarks = $r['remarks'];
            $claimed = date('Y-m-d H:i:s');            // date the requestor claimed the credentials
        }
        $repo->updateStatus($id, $to, $scheduled, $remarks, $claimed);
        Http::send(['ok' => true, 'message' => $r['reference'] . ' is now ' . $to . '.']);
    }

    default:
        Http::fail('Unknown action.', 404);
}
