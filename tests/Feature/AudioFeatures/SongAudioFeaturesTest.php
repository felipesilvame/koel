<?php

namespace Tests\Feature\AudioFeatures;

use App\AudioFeatures\Http\Resources\AudioFeaturesResource;
use App\AudioFeatures\Http\Resources\SongAudioFeaturesResource;
use App\AudioFeatures\Jobs\AnalyzeSongAudioFeaturesJob;
use App\AudioFeatures\Models\SongAudioFeature;
use App\Models\Song;
use Illuminate\Support\Facades\Queue;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_admin;
use function Tests\create_manager;

class SongAudioFeaturesTest extends TestCase
{
    private Song $song;

    public function setUp(): void
    {
        parent::setUp();

        Queue::fake();

        $this->song = Song::factory()->createOne();

        config([
            'audio-features.enabled' => true,
            'audio-features.python_path' => PHP_BINARY,
        ]);
    }

    #[Test]
    public function fetchFeatures(): void
    {
        $features = SongAudioFeature::factory()->for($this->song)->createOne();

        $this
            ->getAs("api/songs/{$this->song->id}/audio-features")
            ->assertOk()
            ->assertJsonStructure([
                ...SongAudioFeaturesResource::JSON_STRUCTURE,
                'audio_features' => AudioFeaturesResource::JSON_STRUCTURE,
            ])
            ->assertJsonPath('song_id', $this->song->id)
            ->assertJsonPath('analysis_status', 'completed')
            ->assertJsonPath('audio_features.tempo', $features->tempo)
            ->assertJsonPath('audio_features.source', 'local_worker');
    }

    #[Test]
    public function fetchNothingForASongThatWasNeverAnalyzed(): void
    {
        $this
            ->getAs("api/songs/{$this->song->id}/audio-features")
            ->assertOk()
            ->assertJsonPath('analysis_status', null)
            ->assertJsonPath('audio_features', null);
    }

    #[Test]
    public function songsComeWithTheirFeatures(): void
    {
        $features = SongAudioFeature::factory()->for($this->song)->createOne();

        $this
            ->getAs("api/songs/{$this->song->id}")
            ->assertOk()
            ->assertJsonPath('analysis_status', 'completed')
            ->assertJsonPath('audio_features.energy', $features->energy);
    }

    #[Test]
    public function adminRequestsAnAnalysis(): void
    {
        $this
            ->postAs("api/songs/{$this->song->id}/analyze-features", [], create_admin())
            ->assertAccepted()
            ->assertJsonPath('analysis_status', 'pending');

        Queue::assertPushedOn('audio-analysis', AnalyzeSongAudioFeaturesJob::class);
    }

    #[Test]
    public function onlyAdminsRequestAnAnalysis(): void
    {
        $this->postAs("api/songs/{$this->song->id}/analyze-features", [], create_manager())->assertForbidden();

        Queue::assertNothingPushed();
    }

    #[Test]
    public function episodesCannotBeAnalyzed(): void
    {
        $episode = Song::factory()->asEpisode()->createOne();

        $this->postAs("api/songs/{$episode->id}/analyze-features", [], create_admin())->assertForbidden();
    }

    #[Test]
    public function saysWhenTheAnalyzerIsNotSetUp(): void
    {
        config(['audio-features.python_path' => '/no/such/python']);

        $this
            ->postAs("api/songs/{$this->song->id}/analyze-features", [], create_admin())
            ->assertServiceUnavailable()
            ->assertJsonPath('message', __('audio_features.analyzer_unavailable'));
    }

    #[Test]
    public function unavailableWhenDisabled(): void
    {
        config(['audio-features.enabled' => false]);

        $this->getAs("api/songs/{$this->song->id}/audio-features")->assertNotFound();
    }

    #[Test]
    public function initialDataTellsWhetherFeaturesAreUsed(): void
    {
        $this->getAs('api/data')->assertOk()->assertJsonPath('uses_audio_features', true);
    }
}
