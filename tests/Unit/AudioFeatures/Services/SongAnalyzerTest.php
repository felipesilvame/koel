<?php

namespace Tests\Unit\AudioFeatures\Services;

use App\AudioFeatures\Enums\AnalysisStatus;
use App\AudioFeatures\Enums\AudioFeatureSource;
use App\AudioFeatures\Events\SongAudioFeaturesAnalyzed;
use App\AudioFeatures\Exceptions\AudioFeatureExtractionException;
use App\AudioFeatures\Models\SongAudioFeature;
use App\AudioFeatures\Services\AudioFeatureExtractor;
use App\AudioFeatures\Services\AudioFeatureService;
use App\AudioFeatures\Services\SongAnalyzer;
use App\AudioFeatures\Values\AudioFeatures;
use App\Enums\SongStorageType;
use App\Models\Song;
use App\Services\SongStorages\S3CompatibleStorage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\File;
use Mockery;
use Mockery\MockInterface;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SongAnalyzerTest extends TestCase
{
    private AudioFeatureExtractor|MockInterface $extractor;
    private SongAnalyzer $analyzer;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake(SongAudioFeaturesAnalyzed::class);

        $this->extractor = Mockery::mock(AudioFeatureExtractor::class);
        $this->analyzer = new SongAnalyzer($this->extractor, new AudioFeatureService());
    }

    #[Test]
    public function replaceTheFeaturesAndAnnounceThem(): void
    {
        $song = Song::factory()->createOne(['path' => '/music/song.mp3']);
        SongAudioFeature::factory()->for($song)->createOne([
            'source' => AudioFeatureSource::ANNAS_ARCHIVE,
            'analyzed_at' => null,
        ]);

        $this->extractor
            ->expects('extractFromFile')
            ->with('/music/song.mp3')
            ->andReturnUsing(static function () use ($song): AudioFeatures {
                self::assertSame(AnalysisStatus::PROCESSING, $song->fresh()->audio_analysis_status);

                return self::makeFeatures();
            });

        $this->analyzer->analyzeSong($song);

        $song->refresh();

        self::assertSame(115.98, $song->audioFeatures->tempo);
        self::assertSame(AudioFeatureSource::LOCAL_WORKER, $song->audioFeatures->source);
        self::assertNotNull($song->audioFeatures->analyzed_at);
        self::assertSame(AnalysisStatus::COMPLETED, $song->audio_analysis_status);

        Event::assertDispatched(SongAudioFeaturesAnalyzed::class, static fn (SongAudioFeaturesAnalyzed $event): bool => $event->song->is(
            $song,
        ));
    }

    #[Test]
    public function analyzeATemporaryCopyOfARemoteFile(): void
    {
        $song = Song::factory()->createOne([
            'path' => 's3://bucket/song.mp3',
            'storage' => SongStorageType::S3,
        ]);

        $localCopy = artifact_path('tmp/song-analyzer-test.mp3');
        File::put($localCopy, 'audio');

        $this
            ->mock(S3CompatibleStorage::class)
            ->expects('getLocalPath')
            ->with('s3://bucket/song.mp3')
            ->andReturn($localCopy);

        $this->extractor
            ->expects('extractFromFile')
            ->with($localCopy)
            ->andThrow(AudioFeatureExtractionException::analyzerFailed('Boom'));

        self::assertThrows(fn () => $this->analyzer->analyzeSong($song), AudioFeatureExtractionException::class);

        self::assertFileDoesNotExist($localCopy);
    }

    private static function makeFeatures(): AudioFeatures
    {
        return AudioFeatures::make(
            danceability: 0.8,
            energy: 0.7,
            valence: 0.6,
            tempo: 115.98,
            loudness: -11.71,
            key: 11,
            mode: 0,
            acousticness: 0.2,
            instrumentalness: 0.1,
            liveness: 0.1,
            speechiness: 0.03,
        );
    }
}
