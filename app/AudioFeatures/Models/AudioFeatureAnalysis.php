<?php

declare(strict_types=1);

namespace App\AudioFeatures\Models;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\Models\Song;
use Carbon\Carbon;
use Database\Factories\AudioFeatureAnalysisFactory;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\Unguarded;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * How far the local worker has got with a song. It's apart from the features themselves, which a song can
 * have without ever being analyzed here, or keep while it's analyzed again.
 *
 * @property string $song_id
 * @property Song $song
 * @property AnalysisStatus $status
 * @property Carbon $created_at
 * @property Carbon $updated_at
 *
 * @method static AudioFeatureAnalysisFactory factory(...$parameters)
 */
#[Table(name: 'audio_feature_analyses', key: 'song_id', keyType: 'string', incrementing: false)]
#[Unguarded]
#[UseFactory(AudioFeatureAnalysisFactory::class)]
class AudioFeatureAnalysis extends Model
{
    use HasFactory;

    protected function casts(): array
    {
        return [
            'status' => AnalysisStatus::class,
        ];
    }

    public function song(): BelongsTo
    {
        return $this->belongsTo(Song::class);
    }
}
