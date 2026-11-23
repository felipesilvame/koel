<?php

namespace Database\Factories;

use App\AudioFeatures\Enums\AudioFeatureSource;
use App\AudioFeatures\Models\SongAudioFeature;
use App\Models\Song;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<SongAudioFeature> */
class SongAudioFeatureFactory extends Factory
{
    protected $model = SongAudioFeature::class;

    /** @inheritdoc */
    public function definition(): array
    {
        return [
            'song_id' => Song::factory(),
            'danceability' => fake()->randomFloat(4, 0, 1),
            'energy' => fake()->randomFloat(4, 0, 1),
            'valence' => fake()->randomFloat(4, 0, 1),
            'tempo' => fake()->randomFloat(2, 60, 200),
            'loudness' => fake()->randomFloat(2, -20, -4),
            'key' => fake()->numberBetween(0, 11),
            'mode' => fake()->numberBetween(0, 1),
            'acousticness' => fake()->randomFloat(4, 0, 1),
            'instrumentalness' => fake()->randomFloat(4, 0, 1),
            'liveness' => fake()->randomFloat(4, 0, 1),
            'speechiness' => fake()->randomFloat(4, 0, 1),
            'source' => AudioFeatureSource::LOCAL_WORKER,
            'analyzed_at' => now(),
        ];
    }
}
