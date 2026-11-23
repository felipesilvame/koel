<?php

namespace Tests\Feature\AudioFeatures;

use App\AudioFeatures\Events\SongAudioFeaturesAnalyzed;
use App\AudioFeatures\Models\AudioFeatureAnalysis;
use App\AudioFeatures\Models\SongAudioFeature;
use App\Models\Song;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SongAudioFeaturesChannelTest extends TestCase
{
    #[Test]
    public function broadcastsTheFeaturesToListeners(): void
    {
        $song = Song::factory()->createOne();
        $features = SongAudioFeature::factory()->for($song)->createOne();

        $event = new SongAudioFeaturesAnalyzed($song);
        $payload = $event->broadcastWith();

        self::assertSame('private-audio-features', $event->broadcastOn()->name);
        self::assertSame($song->id, $payload['song_id']);
        self::assertSame($features->danceability, $payload['audio_features']['danceability']);
    }

    #[Test]
    public function broadcastsAFailure(): void
    {
        $analysis = AudioFeatureAnalysis::factory()->failed()->createOne();

        $payload = json_decode(json_encode((new SongAudioFeaturesAnalyzed($analysis->song))->broadcastWith()), true);

        self::assertSame('failed', $payload['analysis_status']);
        self::assertNull($payload['audio_features']);
    }
}
