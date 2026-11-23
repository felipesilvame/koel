<?php

declare(strict_types=1);

namespace App\AudioFeatures\Http\Resources;

use App\Models\Song;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Http\Resources\MergeValue;
use Illuminate\Http\Resources\MissingValue;

/**
 * A song's audio features, if any, and how far the worker has got with analyzing it.
 */
class SongAudioFeaturesResource extends JsonResource
{
    public const array JSON_STRUCTURE = [
        'type',
        'song_id',
        'analysis_status',
        'audio_features',
    ];

    public function __construct(
        private readonly Song $song,
    ) {
        parent::__construct($song);
    }

    /**
     * What `SongResource` adds to a song whose features were loaded.
     */
    public static function mergeIntoSongWhenLoaded(Song $song): MergeValue|MissingValue
    {
        if (!$song->relationLoaded('audioFeatures')) {
            return new MissingValue();
        }

        return new MergeValue([
            'analysis_status' => $song->audio_analysis_status,
            'audio_features' => self::resolveFeatures($song),
        ]);
    }

    /** @inheritdoc */
    public function toArray(Request $request): array
    {
        $this->song->loadMissing('audioFeatures', 'audioFeatureAnalysis');

        return [
            'type' => 'song-audio-features',
            'song_id' => $this->song->id,
            'analysis_status' => $this->song->audio_analysis_status,
            'audio_features' => self::resolveFeatures($this->song),
        ];
    }

    /** @return array<string, mixed>|null */
    private static function resolveFeatures(Song $song): ?array
    {
        return $song->audioFeatures ? AudioFeaturesResource::make($song->audioFeatures)->resolve() : null;
    }
}
