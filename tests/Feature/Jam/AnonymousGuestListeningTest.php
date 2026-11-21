<?php

namespace Tests\Feature\Jam;

use App\Jam\Http\Resources\JamRadioStationResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Album;
use App\Models\Artist;
use App\Models\Organization;
use App\Models\RadioStation;
use App\Models\Song;
use App\Models\User;
use App\Services\Radio\RadioStreamMetadata;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\test_path;

class AnonymousGuestListeningTest extends TestCase
{
    private JamSession $session;
    private AnonymousGuest $guest;
    private Song $queuedSong;

    public function setUp(): void
    {
        parent::setUp();

        $this->session = JamSession::factory()->createOne();
        $this->guest = AnonymousGuest::factory()->for($this->session, 'session')->createOne();
        $this->queuedSong = Song::factory()->createOne(['path' => test_path('songs/blank.mp3')]);

        app(JamStateStore::class)->putState(
            $this->session,
            JamState::make(queue: JamQueue::make([
                $this->queuedSong->id,
            ])),
        );

        $this->withToken($this->guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY])->plainTextToken);
    }

    #[Test]
    public function guestGetsAPlayUrlForAQueuedSong(): void
    {
        $url = $this->getJson($this->jamUrl("songs/{$this->queuedSong->id}/play-url"))->assertOk()->json('url');

        self::assertStringContainsString("jam/stream/{$this->session->uuid}/songs/{$this->queuedSong->id}", $url);
        self::assertStringContainsString("guest={$this->guest->public_id}", $url);
    }

    #[Test]
    public function guestCannotGetAPlayUrlForASongOutsideTheQueue(): void
    {
        $song = Song::factory()->createOne();

        $this->getJson($this->jamUrl("songs/$song->id/play-url"))->assertForbidden();
    }

    #[Test]
    public function streamUrlStopsWorkingOnceTheGuestIsGone(): void
    {
        $url = $this->getJson($this->jamUrl("songs/{$this->queuedSong->id}/play-url"))->json('url');

        $this->guest->delete();

        $this->get($url)->assertUnauthorized();
    }

    #[Test]
    public function tamperedStreamUrlIsRejected(): void
    {
        $otherSong = Song::factory()->createOne();
        $url = $this->getJson($this->jamUrl("songs/{$this->queuedSong->id}/play-url"))->json('url');

        $this->get(Str::replace($this->queuedSong->id, $otherSong->id, $url))->assertForbidden();
    }

    #[Test]
    public function guestSeesTheArtistOfAQueuedSong(): void
    {
        $this
            ->getJson($this->jamUrl("artists/{$this->queuedSong->artist_id}"))
            ->assertOk()
            ->assertJsonPath('id', $this->queuedSong->artist_id);

        $this->getJson($this->jamUrl("artists/{$this->queuedSong->artist_id}/information"))->assertOk();
    }

    #[Test]
    public function guestSeesOnlyTheQueuedSongsOfAnArtist(): void
    {
        $songOfTheArtistOutsideTheQueue = Song::factory()->for($this->queuedSong->album)->createOne();

        $this
            ->getJson($this->jamUrl("artists/{$this->queuedSong->artist_id}/songs"))
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $this->queuedSong->id)
            ->assertJsonMissing(['id' => $songOfTheArtistOutsideTheQueue->id]);
    }

    #[Test]
    public function guestCannotBrowseOtherArtists(): void
    {
        $artist = Artist::factory()->createOne();

        $this->getJson($this->jamUrl("artists/$artist->id"))->assertForbidden();
        $this->getJson($this->jamUrl("artists/$artist->id/information"))->assertForbidden();
    }

    #[Test]
    public function guestSeesTheAlbumOfAQueuedSong(): void
    {
        $this
            ->getJson($this->jamUrl("albums/{$this->queuedSong->album_id}"))
            ->assertOk()
            ->assertJsonPath('id', $this->queuedSong->album_id);

        $this->getJson($this->jamUrl("albums/{$this->queuedSong->album_id}/information"))->assertOk();
    }

    #[Test]
    public function guestSeesOnlyTheQueuedSongsOfAnAlbum(): void
    {
        $songOfTheAlbumOutsideTheQueue = Song::factory()->for($this->queuedSong->album)->createOne();

        $this
            ->getJson($this->jamUrl("albums/{$this->queuedSong->album_id}/songs"))
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.id', $this->queuedSong->id)
            ->assertJsonMissing(['id' => $songOfTheAlbumOutsideTheQueue->id]);
    }

    #[Test]
    public function guestCannotBrowseOtherAlbums(): void
    {
        $album = Album::factory()->createOne();

        $this->getJson($this->jamUrl("albums/$album->id"))->assertForbidden();
    }

    #[Test]
    public function guestListsThePublicStationsOfTheHostsLibrary(): void
    {
        $host = $this->session->host;
        $hostsPublicStation = RadioStation::factory()->for($host)->createOne(['is_public' => true]);
        $colleaguesPublicStation = RadioStation::factory()->for(User::factory()->for($host->organization))->createOne([
            'is_public' => true,
        ]);

        RadioStation::factory()->for($host)->createOne(['is_public' => false]);
        RadioStation::factory()->for(User::factory()->for(Organization::factory()))->createOne(['is_public' => true]);

        $response = $this
            ->getJson($this->jamUrl('radio/stations'))
            ->assertOk()
            ->assertJsonStructure(['*' => JamRadioStationResource::JSON_STRUCTURE]);

        self::assertEqualsCanonicalizing(
            [$hostsPublicStation->id, $colleaguesPublicStation->id],
            $response->collect()->pluck('id')->all(),
        );
    }

    #[Test]
    public function guestTunesInToAPublicStation(): void
    {
        $station = RadioStation::factory()->for($this->session->host)->createOne(['is_public' => true]);
        RadioStreamMetadata::cache($station, 'Artist - Great Song');

        $url = $this->getJson($this->jamUrl("radio/stations/$station->id/stream-url"))->assertOk()->json('url');

        self::assertStringContainsString("jam/stream/{$this->session->uuid}/radio/$station->id", $url);

        $this
            ->getJson($this->jamUrl("radio/stations/$station->id/now-playing"))
            ->assertOk()
            ->assertJsonPath('stream_title', 'Artist - Great Song');
    }

    #[Test]
    public function guestCannotTuneInToThePrivateStationOfTheHost(): void
    {
        $station = RadioStation::factory()->for($this->session->host)->createOne(['is_public' => false]);

        $this->getJson($this->jamUrl("radio/stations/$station->id/stream-url"))->assertForbidden();
        $this->getJson($this->jamUrl("radio/stations/$station->id/now-playing"))->assertForbidden();
    }

    #[Test]
    public function guestJoinsThePresenceChannel(): void
    {
        config([
            'broadcasting.default' => 'pusher',
            'broadcasting.connections.pusher.key' => 'pusher-key',
            'broadcasting.connections.pusher.secret' => 'pusher-secret',
            'broadcasting.connections.pusher.app_id' => 'pusher-app-id',
            'broadcasting.connections.pusher.options.cluster' => 'eu',
        ]);

        require base_path('routes/jam-channels.php');

        $response = $this->postJson('api/jam/broadcasting/auth', [
            'channel_name' => "presence-jam.{$this->session->uuid}",
            'socket_id' => '1234.5678',
        ])->assertOk();

        $channelData = json_decode($response->json('channel_data'), true);

        self::assertSame($this->guest->public_id, $channelData['user_id']);
        self::assertSame(
            ['id' => $this->guest->public_id, 'name' => $this->guest->name, 'avatar' => $this->guest->avatar],
            $channelData['user_info'],
        );
    }

    #[Test]
    public function guestCannotAskForOtherChannels(): void
    {
        $this->postJson('api/jam/broadcasting/auth', [
            'channel_name' => "private-user.{$this->session->host->public_id}",
            'socket_id' => '1234.5678',
        ])->assertJsonValidationErrors('channel_name');
    }

    private function jamUrl(string $path): string
    {
        return "api/jam/{$this->session->uuid}/$path";
    }
}
