<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Http\Resources\AnonymousGuestAccessResource;
use App\Jam\Http\Resources\AnonymousGuestResource;
use App\Jam\Http\Resources\JamQueueResource;
use App\Jam\Http\Resources\JamSyncResource;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Song;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\PersonalAccessToken;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class AnonymousGuestTest extends TestCase
{
    private JamSession $session;

    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamSessionUpdated::class, JamSessionClosed::class]);

        $this->session = JamSession::factory()->createOne(['code' => 'ABC234']);
    }

    #[Test]
    public function joinWithCodeAndName(): void
    {
        $response = $this
            ->postJson('api/jam/guests', ['code' => 'abc234', 'name' => 'Ana'])
            ->assertCreated()
            ->assertJsonStructure(AnonymousGuestAccessResource::JSON_STRUCTURE)
            ->assertJsonPath('guest.name', 'Ana')
            ->assertJsonPath('session.id', $this->session->uuid)
            ->assertJsonPath('session.participants.1.name', 'Ana')
            ->assertJsonPath('session.participants.1.role', 'anonymous-guest');

        /** @var AnonymousGuest $guest */
        $guest = $this->session->anonymousGuests()->sole();

        self::assertSame($guest->public_id, $response->json('guest.id'));
        self::assertTrue($guest->tokens()->sole()->can(AnonymousGuest::TOKEN_ABILITY));
        self::assertFalse($guest->tokens()->sole()->can('*'));
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function joinWithUnknownCode(): void
    {
        $this->postJson('api/jam/guests', ['code' => 'ZZZ999', 'name' => 'Ana'])->assertNotFound();
    }

    #[Test]
    public function cannotJoinWhenTheHostKeepsAnonymousGuestsOut(): void
    {
        $this->session->update(['allow_anonymous_guests' => false]);

        $this->postJson('api/jam/guests', ['code' => 'ABC234', 'name' => 'Ana'])->assertForbidden();

        self::assertSame(0, $this->session->anonymousGuests()->count());
    }

    #[Test]
    public function joinRequiresAName(): void
    {
        $this->postJson('api/jam/guests', ['code' => 'ABC234'])->assertJsonValidationErrors('name');
    }

    #[Test]
    public function guestFollowsTheJam(): void
    {
        $song = Song::factory()->createOne();
        $this->putState(JamState::make(queue: JamQueue::make([$song->id])));

        $guest = $this->createGuest();

        $this->asGuest($guest)->getJson('api/jam/current')->assertOk()->assertJsonPath('id', $this->session->uuid);

        $this
            ->getJson("api/jam/{$this->session->uuid}/sync")
            ->assertOk()
            ->assertJsonStructure(JamSyncResource::JSON_STRUCTURE)
            ->assertJsonPath('queue.songs.0.id', $song->id);

        $this
            ->getJson("api/jam/{$this->session->uuid}/queue")
            ->assertOk()
            ->assertJsonStructure(JamQueueResource::JSON_STRUCTURE);

        $this->getJson('api/jam/clock')->assertOk()->assertJsonStructure(['server_time_ms']);
    }

    #[Test]
    public function guestCannotFollowAnotherJam(): void
    {
        $otherSession = JamSession::factory()->createOne();

        $this->asGuest($this->createGuest())->getJson("api/jam/{$otherSession->uuid}/sync")->assertForbidden();
    }

    #[Test]
    public function guestFetchesTheirProfile(): void
    {
        $guest = $this->createGuest();

        $this
            ->asGuest($guest)
            ->getJson('api/jam/guests/me')
            ->assertOk()
            ->assertJsonStructure([
                'guest' => AnonymousGuestResource::JSON_STRUCTURE,
                'uses_radio',
                'uses_musicbrainz',
                'uses_last_fm',
                'uses_spotify',
                'supports_transcoding',
            ])
            ->assertJsonPath('guest.id', $guest->public_id)
            ->assertJsonPath('guest.session_id', $this->session->uuid);
    }

    #[Test]
    public function signedInUsersHaveNoUseForGuestRoutes(): void
    {
        $this->getAs('api/jam/guests/me', $this->session->host)->assertUnauthorized();
    }

    /** @return array<string, array{string, string}> */
    public static function provideRoutesForSignedInUsers(): array
    {
        return [
            'initial data' => ['get', 'api/data'],
            'songs' => ['get', 'api/songs'],
            'Jam playback' => ['post', 'api/jam/{session}/playback'],
            'Jam queue update' => ['put', 'api/jam/{session}/queue'],
            'Jam settings' => ['patch', 'api/jam/{session}'],
            "Koel's own channel auth" => ['post', 'api/broadcasting/auth'],
        ];
    }

    #[Test]
    #[DataProvider('provideRoutesForSignedInUsers')]
    public function guestIsForbiddenRatherThanLoggedOutOnRoutesForSignedInUsers(string $method, string $uri): void
    {
        $this
            ->asGuest($this->createGuest())
            ->json($method, str_replace('{session}', $this->session->uuid, $uri))
            ->assertForbidden();
    }

    #[Test]
    public function guestLeaves(): void
    {
        $guest = $this->createGuest();

        $this->asGuest($guest)->postJson("api/jam/{$this->session->uuid}/leave")->assertNoContent();

        self::assertModelMissing($guest);
        self::assertSame(0, PersonalAccessToken::query()->count());
        self::assertTrue($this->session->refresh()->is_active);
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function hostRemovesAnAnonymousGuest(): void
    {
        $guest = $this->createGuest();
        $guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY]);

        $this->deleteAs(
            "api/jam/{$this->session->uuid}/anonymous-guests/$guest->public_id",
            [],
            $this->session->host,
        )->assertNoContent();

        self::assertModelMissing($guest);
        self::assertFalse($guest->tokens()->exists());
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function hostCannotRemoveTheGuestOfAnotherJam(): void
    {
        $guest = AnonymousGuest::factory()->createOne();

        $this->deleteAs(
            "api/jam/{$this->session->uuid}/anonymous-guests/$guest->public_id",
            [],
            $this->session->host,
        )->assertNotFound();

        self::assertModelExists($guest);
    }

    #[Test]
    public function guestOfTheJamCannotRemoveAnotherGuest(): void
    {
        $guest = $this->createGuest();
        $otherGuest = $this->createGuest();

        $this
            ->asGuest($guest)
            ->deleteJson("api/jam/{$this->session->uuid}/anonymous-guests/$otherGuest->public_id")
            ->assertForbidden();

        self::assertModelExists($otherGuest);
    }

    #[Test]
    public function endingTheJamSendsItsAnonymousGuestsAway(): void
    {
        $guest = $this->createGuest();
        $guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY]);

        $this->deleteAs("api/jam/{$this->session->uuid}", [], $this->session->host)->assertNoContent();

        self::assertModelMissing($guest);
        self::assertFalse($guest->tokens()->exists());
        Event::assertDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function keepingAnonymousGuestsOutSendsAwayTheOnesListening(): void
    {
        $guest = $this->createGuest();

        $this
            ->patchAs("api/jam/{$this->session->uuid}", ['allow_anonymous_guests' => false], $this->session->host)
            ->assertOk()
            ->assertJsonPath('allow_anonymous_guests', false)
            ->assertJsonCount(1, 'participants');

        self::assertModelMissing($guest);
    }

    private function createGuest(): AnonymousGuest
    {
        return AnonymousGuest::factory()->for($this->session, 'session')->createOne();
    }

    private function asGuest(AnonymousGuest $guest): static
    {
        return $this->withToken($guest->createToken('koel', [AnonymousGuest::TOKEN_ABILITY])->plainTextToken);
    }

    private function putState(JamState $state): void
    {
        app(JamStateStore::class)->putState($this->session, $state);
    }
}
