<?php

declare(strict_types=1);

namespace App\AudioFeatures\Models;

use App\AudioFeatures\Enums\AudioFeatureSource;
use App\AudioFeatures\Policies\SongAudioFeaturePolicy;
use App\Models\Song;
use Carbon\Carbon;
use Database\Factories\SongAudioFeatureFactory;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\Unguarded;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * The acoustic metrics of a song. Unless noted otherwise, they range from 0 to 1.
 *
 * @property string $song_id
 * @property Song $song
 * @property float $danceability
 * @property float $energy
 * @property float $valence How cheerful the song sounds
 * @property float $tempo In beats per minute, or 0 if the song has no beat to follow
 * @property float $loudness The integrated loudness in LUFS
 * @property int $key The pitch class, from 0 (C) to 11 (B), or -1 if none stands out
 * @property int $mode 1 for major, 0 for minor
 * @property float $acousticness
 * @property float $instrumentalness
 * @property float $liveness
 * @property float $speechiness
 * @property AudioFeatureSource $source
 * @property ?Carbon $analyzed_at When the local worker analyzed the song, if it did
 * @property Carbon $created_at
 * @property Carbon $updated_at
 *
 * @method static SongAudioFeatureFactory factory(...$parameters)
 */
#[Table(name: 'song_audio_features', key: 'song_id', keyType: 'string', incrementing: false)]
#[Unguarded]
#[UseFactory(SongAudioFeatureFactory::class)]
#[UsePolicy(SongAudioFeaturePolicy::class)]
class SongAudioFeature extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'danceability' => 'float',
            'energy' => 'float',
            'valence' => 'float',
            'tempo' => 'float',
            'loudness' => 'float',
            'key' => 'int',
            'mode' => 'int',
            'acousticness' => 'float',
            'instrumentalness' => 'float',
            'liveness' => 'float',
            'speechiness' => 'float',
            'source' => AudioFeatureSource::class,
            'analyzed_at' => 'datetime',
        ];
    }

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }
}
