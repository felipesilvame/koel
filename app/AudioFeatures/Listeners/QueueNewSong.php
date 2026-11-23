<?php

declare(strict_types=1);

namespace App\AudioFeatures\Listeners;

use App\AudioFeatures\Services\AnalysisQueue;
use App\Models\Song;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;

/**
 * Uploads and watched folders add songs without a scan completing, so new songs are queued as they come.
 */
readonly class QueueNewSong implements ShouldHandleEventsAfterCommit
{
    public function __construct(
        private AnalysisQueue $queue,
    ) {}

    public function handle(Song $song): void
    {
        rescue(fn () => $this->queue->queueNewSong($song));
    }
}
