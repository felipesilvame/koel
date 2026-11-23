<?php

declare(strict_types=1);

namespace App\AudioFeatures\Http\Resources;

use App\AudioFeatures\Models\SongAudioFeature;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AudioFeaturesResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'danceability',
        'energy',
        'valence',
        'tempo',
        'loudness',
        'key',
        'mode',
        'acousticness',
        'instrumentalness',
        'liveness',
        'speechiness',
        'source',
        'analyzed_at',
    ];

    public function __construct(
        private readonly SongAudioFeature $features,
    ) {
        parent::__construct($features);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        return [
            'danceability' => $this->features->danceability,
            'energy' => $this->features->energy,
            'valence' => $this->features->valence,
            'tempo' => $this->features->tempo,
            'loudness' => $this->features->loudness,
            'key' => $this->features->key,
            'mode' => $this->features->mode,
            'acousticness' => $this->features->acousticness,
            'instrumentalness' => $this->features->instrumentalness,
            'liveness' => $this->features->liveness,
            'speechiness' => $this->features->speechiness,
            'source' => $this->features->source,
            'analyzed_at' => $this->features->analyzed_at,
        ];
    }
}
