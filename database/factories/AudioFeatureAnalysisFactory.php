<?php

namespace Database\Factories;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\Models\Song;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<AudioFeatureAnalysis> */
class AudioFeatureAnalysisFactory extends Factory
{
    protected $model = AudioFeatureAnalysis::class;

    /** @inheritdoc */
    public function definition(): array
    {
        return [
            'song_id' => Song::factory(),
            'status' => AnalysisStatus::PENDING,
        ];
    }

    public function failed(): self
    {
        return $this->state(['status' => AnalysisStatus::FAILED]);
    }
}
