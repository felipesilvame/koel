<?php

declare(strict_types=1);

namespace App\AudioFeatures\Jobs;

use App\AudioFeatures\Repositories\SongAudioFeatureRepository;
use App\AudioFeatures\Services\AudioFeatureExtractor;
use App\AudioFeatures\Services\AudioFeatureService;
use App\AudioFeatures\Services\SongAnalyzer;
use App\Jobs\QueuedJob;
use App\Models\Song;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Queue\Attributes\DeleteWhenMissingModels;
use Throwable;

#[DeleteWhenMissingModels]
class AnalyzeSongAudioFeaturesJob extends QueuedJob implements ShouldBeUnique
{
    private const int TIMEOUT_MARGIN_SECONDS = 20;

    public int $tries = 2;

    public int $backoff = 30;

    public int $timeout = AudioFeatureExtractor::TIMEOUT_SECONDS + self::TIMEOUT_MARGIN_SECONDS;

    public int $uniqueFor = 86_400;

    public function __construct(
        private readonly Song $song,
        private readonly bool $reanalyze = false,
    ) {}

    public function uniqueId(): string
    {
        return $this->song->id;
    }

    public function handle(
        SongAnalyzer $analyzer,
        AudioFeatureService $service,
        SongAudioFeatureRepository $repository,
    ): void {
        if (!$this->reanalyze && $repository->existsForSong($this->song)) {
            $service->markAnalysisAsCompleted($this->song);

            return;
        }

        $analyzer->analyzeSong($this->song);
    }

    public function failed(Throwable $exception): void
    {
        app(AudioFeatureService::class)->markAnalysisAsFailed($this->song);
    }
}
