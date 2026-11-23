<?php

declare(strict_types=1);

namespace App\AudioFeatures\Console\Commands;

use App\AudioFeatures\Repositories\SongAudioFeatureRepository;
use App\AudioFeatures\Services\AnalysisQueue;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class AnalyzeMissingFeaturesCommand extends Command
{
    protected $signature = 'koel:analyze-missing-features
        {--limit=50 : How many songs to queue at most, or 0 for all of them}
        {--retry-failed : Also queue the songs that could not be analyzed before}';

    protected $description = 'Queue the songs that have no audio features yet for analysis.';

    public function __construct(
        private readonly AnalysisQueue $queue,
        private readonly SongAudioFeatureRepository $repository,
    ) {
        parent::__construct();
    }

    public function handle(): int
    {
        if (!$this->queue->isAvailable()) {
            $this->error('The audio analyzer is disabled, or its Python interpreter cannot be run.');

            return self::FAILURE;
        }

        $retryFailed = (bool) $this->option('retry-failed');
        $total = $this->repository->countSongsWithoutFeatures($retryFailed);

        if ($total === 0) {
            $this->info('Every song that can be analyzed already has audio features.');

            return self::SUCCESS;
        }

        $queued = $this->queue->queueSongsWithoutFeatures((int) $this->option('limit') ?: null, $retryFailed);

        $this->info(sprintf(
            'Queued %s of the %d without audio features.',
            Str::plural('song', $queued, prependCount: true),
            $total,
        ));

        return self::SUCCESS;
    }
}
