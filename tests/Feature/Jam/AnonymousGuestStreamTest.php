<?php

namespace Tests\Feature\Jam;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Song;
use Illuminate\Http\Response;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\test_path;

class AnonymousGuestStreamTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        config(['koel.streaming.method' => 'php']);

        ob_start();
    }

    protected function tearDown(): void
    {
        ob_end_clean();

        parent::tearDown();
    }

    #[Test]
    public function guestStreamsAQueuedSong(): void
    {
        $session = JamSession::factory()->createOne();
        $guest = AnonymousGuest::factory()->for($session, 'session')->createOne();
        $song = Song::factory()->createOne(['path' => test_path('songs/blank.mp3')]);

        app(JamStateStore::class)->putState($session, JamState::make(queue: JamQueue::make([$song->id])));

        $url = $this
            ->withToken($guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY])->plainTextToken)
            ->getJson("api/jam/$session->uuid/songs/$song->id/play-url")
            ->json('url');

        $this->get($url, ['Range' => 'bytes=0-99'])->assertStatus(Response::HTTP_PARTIAL_CONTENT)->assertHeader(
            'content-length',
            '100',
        );
    }
}
