<?php

declare(strict_types=1);

namespace App\AudioFeatures\Listeners;

use App\AudioFeatures\Services\AnalysisQueue;

readonly class QueueSongsWithoutFeaturesPostScan
{
    public function __construct(
        private AnalysisQueue $queue,
    ) {}

    public function handle(): void
    {
        rescue(fn (): int => $this->queue->queueSongsWithoutFeatures());
    }
}
