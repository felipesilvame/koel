<?php

declare(strict_types=1);

namespace App\AudioFeatures\Services;

use App\AudioFeatures\Jobs\AnalyzeSongAudioFeaturesJob;
use App\AudioFeatures\Repositories\SongAudioFeatureRepository;
use App\Models\Song;
use Illuminate\Container\Attributes\Config;

/**
 * Hands songs over to the worker. Koel's own dispatcher isn't used, since it runs jobs in place when nothing
 * is broadcast, and an analysis takes far too long for that.
 */
class AnalysisQueue
{
    public function __construct(
        private readonly AudioFeatureExtractor $extractor,
        private readonly AudioFeatureService $service,
        private readonly SongAudioFeatureRepository $repository,
        #[Config('audio-features.queue')]
        private readonly string $queue = 'audio-analysis',
    ) {}

    public function isAvailable(): bool
    {
        return $this->extractor->isAvailable();
    }

    public function queueNewSong(Song $song): void
    {
        if ($this->isAvailable() && !$song->isEpisode()) {
            $this->queueSong($song);
        }
    }

    public function queueReanalysis(Song $song): void
    {
        $this->dispatchJob($song, new AnalyzeSongAudioFeaturesJob($song, reanalyze: true));
    }

    /**
     * @param ?int $limit How many songs to queue at most. Null for all of them.
     *
     * @return int How many songs were queued
     */
    public function queueSongsWithoutFeatures(?int $limit = null, bool $includeFailed = false): int
    {
        if (!$this->isAvailable()) {
            return 0;
        }

        $songs = $this->repository->lazyGetSongsWithoutFeatures($includeFailed);

        return ($limit === null ? $songs : $songs->take($limit))->tapEach($this->queueSong(...))->count();
    }

    private function queueSong(Song $song): void
    {
        $this->dispatchJob($song, new AnalyzeSongAudioFeaturesJob($song));
    }

    private function dispatchJob(Song $song, AnalyzeSongAudioFeaturesJob $job): void
    {
        $this->service->markAnalysisAsPending($song);

        dispatch($job)->onQueue($this->queue);
    }
}
