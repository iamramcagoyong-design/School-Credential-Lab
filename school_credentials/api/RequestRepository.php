<?php
require_once __DIR__ . '/Database.php';

/** STRUCTURAL pattern: Repository/Facade - hides all SQL for credentials requests behind simple methods. */
final class RequestRepository
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    private static function fmt(?string $dt): ?string
    {
        return $dt ? date('F j, Y g:i A', strtotime($dt)) : null;
    }

    /** Add purposes, documents, totals and formatted dates to a credentials_request row. */
    private function hydrate(array $r): array
    {
        $s = $this->db->prepare(
            'SELECT p.requestpurposeid, t.typeid, t.typename, d.docid, d.document, rd.fee
               FROM credentials_request_purpose p
               JOIN credentials_request_type t ON t.typeid = p.typeid
          LEFT JOIN credentials_request_document rd ON rd.requestpurposeid = p.requestpurposeid
          LEFT JOIN credentials_doc d ON d.docid = rd.docid
              WHERE p.requestidid = ?
           ORDER BY p.requestpurposeid, rd.requestdocumentid');
        $s->execute([$r['requestedid']]);
        $purposes = []; $total = 0.0;
        foreach ($s->fetchAll() as $row) {
            $pid = $row['requestpurposeid'];
            $purposes[$pid] ??= ['typeid' => (int)$row['typeid'], 'typename' => $row['typename'], 'documents' => []];
            if ($row['docid']) {
                $purposes[$pid]['documents'][] = ['docid' => (int)$row['docid'], 'document' => $row['document'], 'fee' => (float)$row['fee']];
                $total += (float)$row['fee'];
            }
        }
        $r['reference']        = 'CR-' . str_pad((string)$r['requestedid'], 6, '0', STR_PAD_LEFT);
        $r['purposes']         = array_values($purposes);
        $r['total']            = $total;
        $r['daterequested_fmt'] = self::fmt($r['daterequested']);
        $r['scheduleddate_fmt'] = self::fmt($r['scheduleddate']);
        $r['claimeddate_fmt']   = self::fmt($r['claimeddate']);
        return $r;
    }

    public function find(int $id): ?array
    {
        $s = $this->db->prepare('SELECT * FROM credentials_request WHERE requestedid = ?');
        $s->execute([$id]);
        $r = $s->fetch();
        return $r ? $this->hydrate($r) : null;
    }

    public function latestForUser(int $userid): ?array
    {
        $s = $this->db->prepare('SELECT * FROM credentials_request WHERE userid = ? ORDER BY requestedid DESC LIMIT 1');
        $s->execute([$userid]);
        $r = $s->fetch();
        return $r ? $this->hydrate($r) : null;
    }

    /** Lightweight rows for the registrar's tables (oldest first = FIFO). */
    public function listByStatus(string $status): array
    {
        $s = $this->db->prepare('SELECT requestedid, idno, fullname, programcode, daterequested, status
                                   FROM credentials_request WHERE status = ? ORDER BY daterequested ASC, requestedid ASC');
        $s->execute([$status]);
        return array_map(function ($r) {
            $r['reference'] = 'CR-' . str_pad((string)$r['requestedid'], 6, '0', STR_PAD_LEFT);
            $r['daterequested_fmt'] = date('M d, Y', strtotime($r['daterequested']));
            return $r;
        }, $s->fetchAll());
    }

    public function counts(): array
    {
        $out = ['pending' => 0, 'processing' => 0, 'scheduled' => 0, 'claimed' => 0];
        foreach ($this->db->query('SELECT status, COUNT(*) c FROM credentials_request GROUP BY status') as $row) {
            if (isset($out[$row['status']])) $out[$row['status']] = (int)$row['c'];
        }
        return $out;
    }

    /** Insert the request, its purposes and its documents in one transaction. */
    public function create(int $userid, array $info, string $comments, array $selection): int
    {
        $this->db->beginTransaction();
        try {
            $this->db->prepare('INSERT INTO credentials_request
                (userid, idno, fullname, mobileno, messengername, yeargraduated, programcode, comments, status)
                VALUES (?,?,?,?,?,?,?,?,"pending")')
                ->execute([$userid, $info['idno'], $info['fullname'], $info['mobileno'], $info['messengername'],
                           $info['yeargraduated'], $info['programcode'], $comments]);
            $rid = (int)$this->db->lastInsertId();
            $pStmt = $this->db->prepare('INSERT INTO credentials_request_purpose (requestidid, typeid) VALUES (?,?)');
            $dStmt = $this->db->prepare('INSERT INTO credentials_request_document (requestpurposeid, docid, fee) VALUES (?,?,?)');
            foreach ($selection as $typeid => $docs) {
                $pStmt->execute([$rid, $typeid]);
                $pid = (int)$this->db->lastInsertId();
                foreach ($docs as $docid => $fee) $dStmt->execute([$pid, $docid, $fee]);
            }
            $this->db->commit();
            return $rid;
        } catch (Throwable $e) { $this->db->rollBack(); throw $e; }
    }

    public function updateStatus(int $id, string $status, ?string $scheduled, ?string $remarks, ?string $claimed): void
    {
        $this->db->prepare('UPDATE credentials_request SET status=?, scheduleddate=?, remarks=?, claimeddate=? WHERE requestedid=?')
                 ->execute([$status, $scheduled, $remarks, $claimed, $id]);
    }
}
