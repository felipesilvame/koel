<?php

declare(strict_types=1);

namespace App\AudioFeatures\Repositories;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Models\SongAudioFeature;
use App\Builders\SongBuilder;
use App\Enums\PlayableType;
use App\Models\Song;
use App\Repositories\Repository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\LazyCollection;

/**
 * @extends Repository<SongAudioFeature>
 */
class SongAudioFeatureRepository extends Repository
{
    /** @return LazyCollection<int, Song> */
    public function lazyGetSongsWithoutFeatures(bool $includeFailed = false): LazyCollection
    {
        return self::querySongsWithoutFeatures($includeFailed)->lazyById(column: 'songs.id', alias: 'id');
    }

    public function countSongsWithoutFeatures(bool $includeFailed = false): int
    {
        return self::querySongsWithoutFeatures($includeFailed)->count();
    }

    public function existsForSong(Song $song): bool
    {
        return SongAudioFeature::query()->whereBelongsTo($song)->exists();
    }

    private static function querySongsWithoutFeatures(bool $includeFailed): SongBuilder
    {
        return Song::query(type: PlayableType::SONG)
            ->withoutEagerLoads()
            ->whereDoesntHave('audioFeatures')
            ->unless($includeFailed, static fn (SongBuilder $songs) => $songs->whereDoesntHave('audioFeatureAnalysis', static fn (Builder $analysis) => $analysis->where(
                'status',
                AnalysisStatus::FAILED,
            )));
    }
}
