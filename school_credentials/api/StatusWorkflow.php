<?php
/** BEHAVIORAL pattern: State/Strategy - each status knows which statuses may follow it (Lab 8 table). */
final class StatusWorkflow
{
    private const TRANSITIONS = [
        'pending'    => ['processing'],
        'processing' => ['pending', 'scheduled'],
        'scheduled'  => ['processing', 'claimed'],
        'claimed'    => ['pending', 'processing', 'scheduled'],
    ];

    public static function statuses(): array { return array_keys(self::TRANSITIONS); }
    public static function allowedFrom(string $status): array { return self::TRANSITIONS[$status] ?? []; }
    public static function canMove(string $from, string $to): bool { return in_array($to, self::allowedFrom($from), true); }
}
