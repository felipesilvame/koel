<?php

namespace Tests\Integration\AudioFeatures;

use App\AudioFeatures\Enums\AudioFeatureSource;
use App\AudioFeatures\Models\SongAudioFeature;
use App\Helpers\Uuid;
use App\Models\Song;
use App\Services\Playlist\SmartPlaylistService;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_playlist;

class AcousticSmartPlaylistTest extends TestCase
{
    /** @return array<string, array{string, string, array<string>, array<string>}> */
    public static function provideRules(): array
    {
        return [
            'energy above' => ['audio_features.energy', 'isGreaterThan', ['0.8'], ['Party']],
            'energy is' => ['audio_features.energy', 'is', ['0.9'], ['Party']],
            'danceability below' => ['audio_features.danceability', 'isLessThan', ['0.5'], ['Ballad']],
            'valence between' => ['audio_features.valence', 'isBetween', ['0.1', '0.3'], ['Ballad']],
            'tempo between' => ['audio_features.tempo', 'isBetween', ['120', '135'], ['Party']],
            'acousticness above' => ['audio_features.acousticness', 'isGreaterThan', ['0.5'], ['Ballad']],
            'songs without features are not at any tempo' => [
                'audio_features.tempo',
                'isNot',
                ['128'],
                ['Ballad', 'Unanalyzed'],
            ],
        ];
    }

    /**
     * @param array<string> $value
     * @param array<string> $matchingTitles
     */
    #[Test]
    #[DataProvider('provideRules')]
    public function filterSongsByAudioFeatures(
        string $model,
        string $operator,
        array $value,
        array $matchingTitles,
    ): void {
        SongAudioFeature::factory()->for(Song::factory()->createOne(['title' => 'Party']))->createOne([
            'energy' => 0.9,
            'danceability' => 0.8,
            'valence' => 0.7,
            'tempo' => 128,
            'acousticness' => 0.1,
            'source' => AudioFeatureSource::LOCAL_WORKER,
        ]);

        SongAudioFeature::factory()->for(Song::factory()->createOne(['title' => 'Ballad']))->createOne([
            'energy' => 0.2,
            'danceability' => 0.4,
            'valence' => 0.2,
            'tempo' => 72.5,
            'acousticness' => 0.9,
            'source' => AudioFeatureSource::ANNAS_ARCHIVE,
        ]);

        Song::factory()->createOne(['title' => 'Unanalyzed']);

        $playlist = create_playlist([
            'rules' => [
                [
                    'id' => Uuid::generate(),
                    'rules' => [
                        ['id' => Uuid::generate(), 'model' => $model, 'operator' => $operator, 'value' => $value],
                    ],
                ],
            ],
        ]);

        self::assertSame(
            $matchingTitles,
            app(SmartPlaylistService::class)->getSongs($playlist, $playlist->owner)->pluck('title')->all(),
        );
    }
}
