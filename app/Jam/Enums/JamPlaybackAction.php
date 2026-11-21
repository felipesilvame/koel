<?php

declare(strict_types=1);

namespace App\Jam\Enums;

enum JamPlaybackAction: string
{
    case PLAY = 'play';
    case PAUSE = 'pause';
    case RESUME = 'resume';
    case SEEK = 'seek';
    case NEXT = 'next';
    case PREVIOUS = 'previous';
    case ENDED = 'ended';

    /**
     * A track ending is reported by whichever player reaches the end, so any participant may send it.
     */
    public function requiresControl(): bool
    {
        return $this !== self::ENDED;
    }
}
