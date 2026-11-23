<?php

namespace App\Models\Concerns\Songs;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\AudioFeatures\Models\SongAudioFeature;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * @property ?SongAudioFeature $audioFeatures
 * @property ?AudioFeatureAnalysis $audioFeatureAnalysis
 * @property-read ?AnalysisStatus $audio_analysis_status Null if the song is yet to be queued
 */
trait HasAudioFeatures
{
    public function audioFeatures(): HasOne
    {
        return $this->hasOne(SongAudioFeature::class);
    }

    public function audioFeatureAnalysis(): HasOne
    {
        return $this->hasOne(AudioFeatureAnalysis::class);
    }

    public function loadAudioFeaturesIfEnabled(): static
    {
        return config('audio-features.enabled') ? $this->loadMissing('audioFeatures', 'audioFeatureAnalysis') : $this;
    }

    protected function audioAnalysisStatus(): Attribute
    {
        return Attribute::get(
            fn (): ?AnalysisStatus => (
                $this->audioFeatureAnalysis->status ?? ($this->audioFeatures ? AnalysisStatus::COMPLETED : null)
            ),
        )->withoutObjectCaching();
    }
}
