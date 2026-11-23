<?php

declare(strict_types=1);

namespace App\AudioFeatures\Values;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;

/**
 * The acoustic metrics of a track, on the scales that Spotify's dataset uses, so that songs whose features
 * come from different sources compare with each other.
 *
 * @implements Arrayable<string, float|int>
 */
final readonly class AudioFeatures implements Arrayable
{
    private function __construct(
        public float $danceability,
        public float $energy,
        public float $valence,
        public float $tempo,
        public float $loudness,
        public int $key,
        public int $mode,
        public float $acousticness,
        public float $instrumentalness,
        public float $liveness,
        public float $speechiness,
    ) {}

    public static function make(
        float $danceability,
        float $energy,
        float $valence,
        float $tempo,
        float $loudness,
        int $key,
        int $mode,
        float $acousticness,
        float $instrumentalness,
        float $liveness,
        float $speechiness,
    ): self {
        return new self(
            danceability: $danceability,
            energy: $energy,
            valence: $valence,
            tempo: $tempo,
            loudness: $loudness,
            key: $key,
            mode: $mode,
            acousticness: $acousticness,
            instrumentalness: $instrumentalness,
            liveness: $liveness,
            speechiness: $speechiness,
        );
    }

    /** @return array<string, array<mixed>> */
    public static function rules(): array
    {
        $ratio = [Rule::required(), Rule::numeric()->between(0, 1)];

        return [
            'danceability' => $ratio,
            'energy' => $ratio,
            'valence' => $ratio,
            'tempo' => [Rule::required(), Rule::numeric()->between(0, 400)],
            'loudness' => [Rule::required(), Rule::numeric()->between(-100, 20)],
            'key' => [Rule::required(), Rule::numeric()->integer()->between(-1, 11)],
            'mode' => [Rule::required(), Rule::numeric()->integer()->between(0, 1)],
            'acousticness' => $ratio,
            'instrumentalness' => $ratio,
            'liveness' => $ratio,
            'speechiness' => $ratio,
        ];
    }

    /** @param array<string, mixed> $attributes Attributes that `rules()` has validated */
    public static function fromArray(array $attributes): self
    {
        return self::make(
            danceability: (float) Arr::get($attributes, 'danceability'),
            energy: (float) Arr::get($attributes, 'energy'),
            valence: (float) Arr::get($attributes, 'valence'),
            tempo: (float) Arr::get($attributes, 'tempo'),
            loudness: (float) Arr::get($attributes, 'loudness'),
            key: (int) Arr::get($attributes, 'key'),
            mode: (int) Arr::get($attributes, 'mode'),
            acousticness: (float) Arr::get($attributes, 'acousticness'),
            instrumentalness: (float) Arr::get($attributes, 'instrumentalness'),
            liveness: (float) Arr::get($attributes, 'liveness'),
            speechiness: (float) Arr::get($attributes, 'speechiness'),
        );
    }

    /** @inheritdoc */
    public function toArray(): array
    {
        return [
            'danceability' => $this->danceability,
            'energy' => $this->energy,
            'valence' => $this->valence,
            'tempo' => $this->tempo,
            'loudness' => $this->loudness,
            'key' => $this->key,
            'mode' => $this->mode,
            'acousticness' => $this->acousticness,
            'instrumentalness' => $this->instrumentalness,
            'liveness' => $this->liveness,
            'speechiness' => $this->speechiness,
        ];
    }
}
