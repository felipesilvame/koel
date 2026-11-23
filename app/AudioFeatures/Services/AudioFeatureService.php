<?php

declare(strict_types=1);

namespace App\AudioFeatures\Services;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Enums\AudioFeatureSource;
use App\AudioFeatures\Events\SongAudioFeaturesAnalyzed;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\AudioFeatures\Models\SongAudioFeature;
use App\AudioFeatures\Values\AudioFeatures;
use App\Models\Song;

/**
 * Stores what the local worker finds out about songs, and how far it has got with them.
 */
class AudioFeatureService
{
    public function markAnalysisAsPending(Song $song): void
    {
        self::setAnalysisStatus($song, AnalysisStatus::PENDING);
    }

    public function markAnalysisAsProcessing(Song $song): void
    {
        self::setAnalysisStatus($song, AnalysisStatus::PROCESSING);
    }

    public function markAnalysisAsCompleted(Song $song): void
    {
        $this->finishAnalysis($song, AnalysisStatus::COMPLETED);
    }

    public function markAnalysisAsFailed(Song $song): void
    {
        $this->finishAnalysis($song, AnalysisStatus::FAILED);
    }

    public function storeAnalyzedFeatures(Song $song, AudioFeatures $features): void
    {
        SongAudioFeature::query()->updateOrCreate(['song_id' => $song->id], [
            ...$features->toArray(),
            'source' => AudioFeatureSource::LOCAL_WORKER,
            'analyzed_at' => now(),
        ]);

        $this->markAnalysisAsCompleted($song);
    }

    private function finishAnalysis(Song $song, AnalysisStatus $status): void
    {
        self::setAnalysisStatus($song, $status);

        event(new SongAudioFeaturesAnalyzed($song));
    }

    private static function setAnalysisStatus(Song $song, AnalysisStatus $status): void
    {
        AudioFeatureAnalysis::query()->updateOrCreate(['song_id' => $song->id], ['status' => $status]);
    }
}
