<?php

declare(strict_types=1);

namespace App\Jam\Values;

use App\Jam\Enums\JamPlaybackAction;

final readonly class JamPlaybackCommand
{
    private function __construct(
        public JamPlaybackAction $action,
        public ?string $songId,
        public ?int $positionMs,
    ) {}

    public static function make(JamPlaybackAction $action, ?string $songId = null, ?int $positionMs = null): self
    {
        return new self(action: $action, songId: $songId, positionMs: $positionMs);
    }
}
