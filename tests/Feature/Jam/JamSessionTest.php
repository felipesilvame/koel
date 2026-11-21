<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Http\Resources\JamSessionResource;
use App\Jam\Models\JamSession;
use App\Models\Organization;
use Illuminate\Support\Facades\Event;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class JamSessionTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamSessionUpdated::class, JamSessionClosed::class]);
    }

    #[Test]
    public function createMakesTheCreatorTheHost(): void
    {
        $user = create_user(['name' => 'Felipe']);

        $response = $this
            ->postAs('api/jam', ['allow_guest_control' => true], $user)
            ->assertCreated()
            ->assertJsonStructure(JamSessionResource::JSON_STRUCTURE)
            ->assertJsonPath('name', "Felipe's Jam")
            ->assertJsonPath('host_id', $user->public_id)
            ->assertJsonPath('allow_guest_queue', true)
            ->assertJsonPath('allow_guest_control', true)
            ->assertJsonPath('participants.0.role', 'host');

        self::assertMatchesRegularExpression('/^[A-Z2-9]{6}$/', $response->json('code'));
    }

    #[Test]
    public function creatingASessionClosesTheOneTheUserWasHosting(): void
    {
        $previous = JamSession::factory()->createOne();

        $this->postAs('api/jam', [], $previous->host)->assertCreated();

        self::assertFalse($previous->refresh()->is_active);
        Event::assertDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function joinWithCode(): void
    {
        $session = JamSession::factory()->createOne(['code' => 'ABC234']);
        $guest = create_user();

        $this
            ->postAs('api/jam/join', ['code' => 'abc234'], $guest)
            ->assertOk()
            ->assertJsonPath('id', $session->uuid)
            ->assertJsonCount(2, 'participants');

        self::assertTrue($session->hasParticipant($guest));
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function joinWithClosedSessionCode(): void
    {
        JamSession::factory()->closed()->createOne(['code' => 'ABC234']);

        $this->postAs('api/jam/join', ['code' => 'ABC234'])->assertNotFound();
    }

    #[Test]
    public function cannotJoinASessionOfAnotherOrganization(): void
    {
        JamSession::factory()->createOne(['code' => 'ABC234']);
        $outsider = create_user(['organization_id' => Organization::factory()]);

        $this->postAs('api/jam/join', ['code' => 'ABC234'], $outsider)->assertForbidden();
    }

    #[Test]
    public function fetchCurrentSession(): void
    {
        $session = JamSession::factory()->createOne();

        $this->getAs('api/jam/current', $session->host)->assertOk()->assertJsonPath('id', $session->uuid);
    }

    #[Test]
    public function fetchCurrentSessionWhenNotInAny(): void
    {
        JamSession::factory()->createOne();

        $this->getAs('api/jam/current', create_user())->assertNoContent();
    }

    #[Test]
    public function guestLeaves(): void
    {
        $session = JamSession::factory()->createOne();
        $guest = create_user();
        $session->participants()->attach($guest);

        $this->postAs("api/jam/$session->uuid/leave", [], $guest)->assertNoContent();

        self::assertFalse($session->hasParticipant($guest));
        self::assertTrue($session->refresh()->is_active);
    }

    #[Test]
    public function hostLeavesAndHandsTheSessionOver(): void
    {
        $session = JamSession::factory()->createOne();
        $host = $session->host;
        $guest = create_user();
        $session->participants()->attach($guest);

        $this->postAs("api/jam/$session->uuid/leave", ['new_host_id' => $guest->public_id], $host)->assertNoContent();

        $session->refresh();

        self::assertTrue($session->isHostedBy($guest));
        self::assertFalse($session->hasParticipant($host));
        self::assertTrue($session->is_active);
    }

    #[Test]
    public function hostCannotHandTheSessionOverToANonParticipant(): void
    {
        $session = JamSession::factory()->createOne();

        $this
            ->postAs("api/jam/$session->uuid/leave", ['new_host_id' => create_user()->public_id], $session->host)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('new_host_id');

        self::assertTrue($session->refresh()->is_active);
    }

    #[Test]
    public function hostLeavingWithoutHandoverEndsTheSession(): void
    {
        $session = JamSession::factory()->createOne();
        $session->participants()->attach(create_user());

        $this->postAs("api/jam/$session->uuid/leave", [], $session->host)->assertNoContent();

        self::assertFalse($session->refresh()->is_active);
        self::assertCount(0, $session->participants);
        Event::assertDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function hostUpdatesSettings(): void
    {
        $session = JamSession::factory()->createOne();

        $this
            ->patchAs("api/jam/$session->uuid", ['name' => 'Friday', 'allow_guest_queue' => false], $session->host)
            ->assertOk()
            ->assertJsonPath('name', 'Friday')
            ->assertJsonPath('allow_guest_queue', false);

        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function onlyTheHostManagesTheSession(): void
    {
        $session = JamSession::factory()->createOne();
        $guest = create_user();
        $session->participants()->attach($guest);

        $this->patchAs("api/jam/$session->uuid", ['name' => 'Mine now'], $guest)->assertForbidden();
        $this->deleteAs("api/jam/$session->uuid", [], $guest)->assertForbidden();
        $this->deleteAs(
            "api/jam/$session->uuid/participants/{$session->host->public_id}",
            [],
            $guest,
        )->assertForbidden();
    }

    #[Test]
    public function hostClosesTheSession(): void
    {
        $session = JamSession::factory()->createOne();

        $this->deleteAs("api/jam/$session->uuid", [], $session->host)->assertNoContent();

        self::assertFalse($session->refresh()->is_active);
        Event::assertDispatched(JamSessionClosed::class);
    }

    #[Test]
    public function hostRemovesAParticipant(): void
    {
        $session = JamSession::factory()->createOne();
        $guest = create_user();
        $session->participants()->attach($guest);

        $this->deleteAs("api/jam/$session->uuid/participants/$guest->public_id", [], $session->host)->assertNoContent();

        self::assertFalse($session->hasParticipant($guest));
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function hostCannotRemoveThemselves(): void
    {
        $session = JamSession::factory()->createOne();

        $this->deleteAs(
            "api/jam/$session->uuid/participants/{$session->host->public_id}",
            [],
            $session->host,
        )->assertUnprocessable();
    }

    #[Test]
    public function nonParticipantsCannotSeeTheSession(): void
    {
        $session = JamSession::factory()->createOne();

        $this->getAs("api/jam/$session->uuid/sync", create_user())->assertForbidden();
    }
}
