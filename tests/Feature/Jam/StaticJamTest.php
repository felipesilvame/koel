<?php

namespace Tests\Feature\Jam;

use App\Jam\Events\JamSessionClosed;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Http\Resources\StaticJamQuotaResource;
use App\Jam\Http\Resources\StaticJamResource;
use App\Jam\Models\JamSession;
use App\Jam\Models\StaticJam;
use App\Models\Organization;
use App\Services\Image\ImageStorage;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_admin;
use function Tests\create_user;
use function Tests\minimal_base64_encoded_image;

class StaticJamTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        Event::fake([JamSessionUpdated::class, JamSessionClosed::class]);
        Storage::fake(ImageStorage::DISK);
    }

    #[Test]
    public function usersCannotCreateStaticJamsByDefault(): void
    {
        $this->postAs('api/jam/static', ['name' => 'Synthwave'])->assertForbidden();

        self::assertSame(0, StaticJam::query()->count());
    }

    #[Test]
    public function authorizedUserOpensARoom(): void
    {
        $user = create_user(['can_create_static_jams' => true]);

        $response = $this
            ->postAs(
                'api/jam/static',
                [
                    'name' => 'Midnight Synthwave Radio',
                    'code' => 'Synthwave-FM',
                    'description' => 'Join anytime.',
                    'theme' => 'violet',
                    'settings' => ['allow_guest_queue' => false],
                ],
                $user,
            )
            ->assertCreated()
            ->assertJsonStructure(StaticJamResource::JSON_STRUCTURE)
            ->assertJsonPath('code', 'synthwave-fm')
            ->assertJsonPath('theme', 'violet')
            ->assertJsonPath('owner.id', $user->public_id)
            ->assertJsonPath('settings.allow_guest_queue', false)
            ->assertJsonPath('settings.auto_pause_when_empty', true)
            ->assertJsonPath('listeners_count', 0);

        /** @var JamSession $session */
        $session = JamSession::query()->sole();

        self::assertSame($session->uuid, $response->json('session_id'));
        self::assertSame('synthwave-fm', $session->code);
        self::assertSame('Midnight Synthwave Radio', $session->name);
        self::assertFalse($session->allow_guest_queue);
        self::assertTrue($session->isHostedBy($user));
    }

    #[Test]
    public function codeIsMadeFromTheNameWhenThereIsNone(): void
    {
        StaticJam::factory()->createOne(['code' => 'late-night']);

        $response = $this->postAs('api/jam/static', ['name' => 'Late Night!'], create_admin())->assertCreated();

        self::assertMatchesRegularExpression('/^late-night-[a-z0-9]{4}$/', $response->json('code'));
    }

    #[Test]
    public function codeMadeFromAShortNameIsLongEnoughToBeSavedAgain(): void
    {
        $admin = create_admin();

        $code = $this->postAs('api/jam/static', ['name' => 'Z'], $admin)->assertCreated()->json('code');

        self::assertSame('jam-z', $code);
        $this->patchAs("api/jam/static/$code", ['code' => $code], $admin)->assertOk();
    }

    #[Test]
    public function creatingBeyondTheLimitIsRejected(): void
    {
        $user = create_user(['can_create_static_jams' => true, 'max_static_jams' => 1]);
        StaticJam::factory()->for($user, 'owner')->createOne();

        $this
            ->postAs('api/jam/static', ['name' => 'One too many'], $user)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quota');
    }

    #[Test]
    public function roomsThatAnAdminDeactivatedTakeUpNoSlot(): void
    {
        $user = create_user(['can_create_static_jams' => true, 'max_static_jams' => 1]);
        StaticJam::factory()->inactive()->for($user, 'owner')->createOne();

        $this->postAs('api/jam/static', ['name' => 'Replacement'], $user)->assertCreated();
    }

    #[Test]
    public function adminsNeedNoPermissionAndHaveNoLimit(): void
    {
        $admin = create_admin(['can_create_static_jams' => false, 'max_static_jams' => 0]);

        $this->postAs('api/jam/static', ['name' => 'Lobby'], $admin)->assertCreated();
    }

    #[Test]
    public function adminCreatesForAUserBeyondTheUsersLimit(): void
    {
        $user = create_user(['can_create_static_jams' => false, 'max_static_jams' => 0]);

        $this
            ->postAs('api/jam/static', ['name' => 'A gift', 'owner_id' => $user->public_id], create_admin())
            ->assertCreated()
            ->assertJsonPath('owner.id', $user->public_id);
    }

    #[Test]
    public function usersCannotCreateForOthers(): void
    {
        $user = create_user(['can_create_static_jams' => true]);

        $this->postAs(
            'api/jam/static',
            [
                'name' => 'Not mine',
                'owner_id' => create_user()->public_id,
            ],
            $user,
        )->assertForbidden();
    }

    #[Test]
    public function adminsCannotCreateForUsersOfAnotherOrganization(): void
    {
        $outsider = create_user(['organization_id' => Organization::factory()]);

        $this->postAs(
            'api/jam/static',
            [
                'name' => 'Elsewhere',
                'owner_id' => $outsider->public_id,
            ],
            create_admin(),
        )->assertForbidden();
    }

    /** @return array<string, array{string, mixed}> */
    public static function provideInvalidData(): array
    {
        return [
            'description too long' => ['description', str_repeat('a', 257)],
            'unknown theme' => ['theme', 'no-such-theme'],
            'code with spaces' => ['code', 'late night'],
            'code with a hyphen at the end' => ['code', 'late-night-'],
            'code too short' => ['code', 'ab'],
            'code of another Jam' => ['code', 'TAKEN2'],
            'logo that is no image' => ['logo', 'data:image/png;base64,bm90LWFuLWltYWdl'],
            'link image that is no image' => ['og_image', 'data:image/png;base64,bm90LWFuLWltYWdl'],
            'setting that is no switch' => ['settings.allow_guest_queue', 'maybe'],
        ];
    }

    #[Test]
    #[DataProvider('provideInvalidData')]
    public function invalidDataIsRejected(string $field, mixed $value): void
    {
        StaticJam::factory()->createOne(['code' => 'taken2']);

        $data = ['name' => 'Lobby'];
        data_set($data, $field, $value);

        $this->postAs('api/jam/static', $data, create_admin())->assertJsonValidationErrors($field);
    }

    #[Test]
    public function descriptionCanBe256CharactersLong(): void
    {
        $this->postAs(
            'api/jam/static',
            [
                'name' => 'Lobby',
                'description' => str_repeat('ñ', 256),
            ],
            create_admin(),
        )->assertCreated();
    }

    #[Test]
    public function ownerChangesTheRoomForEveryoneInIt(): void
    {
        $owner = create_user(['can_create_static_jams' => true]);
        $staticJam = StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby', 'theme' => 'oak']);

        $this
            ->patchAs(
                'api/jam/static/lobby',
                [
                    'name' => 'The Lounge',
                    'code' => 'lounge',
                    'theme' => null,
                    'settings' => ['allow_guest_control' => true],
                ],
                $owner,
            )
            ->assertOk()
            ->assertJsonPath('code', 'lounge')
            ->assertJsonPath('theme', null)
            ->assertJsonPath('description', $staticJam->description)
            ->assertJsonPath('settings.allow_guest_control', true)
            ->assertJsonPath('settings.allow_guest_queue', true);

        $session = $staticJam->session()->sole();

        self::assertSame('lounge', $session->code);
        self::assertSame('The Lounge', $session->name);
        self::assertTrue($session->allow_guest_control);
        Event::assertDispatched(JamSessionUpdated::class);
    }

    #[Test]
    public function savingTheSameCodeAgainIsFine(): void
    {
        StaticJam::factory()->createOne(['code' => 'lobby']);

        $this->patchAs('api/jam/static/lobby', ['code' => 'lobby', 'name' => 'Lobby'], create_admin())->assertOk();
    }

    #[Test]
    public function usersCannotChangeTheRoomsOfOthers(): void
    {
        StaticJam::factory()->createOne(['code' => 'lobby']);
        $user = create_user(['can_create_static_jams' => true]);

        $this->patchAs('api/jam/static/lobby', ['name' => 'Mine now'], $user)->assertForbidden();
        $this->getAs('api/jam/static/lobby', $user)->assertForbidden();
        $this->deleteAs('api/jam/static/lobby', [], $user)->assertForbidden();
    }

    #[Test]
    public function revokedOwnerKeepsTheRoomButCannotChangeIt(): void
    {
        $owner = create_user(['can_create_static_jams' => false]);
        $staticJam = StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby']);

        $this->postAs('api/jam/static', ['name' => 'Another'], $owner)->assertForbidden();
        $this->patchAs('api/jam/static/lobby', ['name' => 'Changed'], $owner)->assertForbidden();

        $this
            ->postAs('api/jam/join', ['code' => 'lobby'], $owner)
            ->assertOk()
            ->assertJsonPath('id', $staticJam->session->uuid);
    }

    #[Test]
    public function revokedOwnerCanStillDeleteTheRoom(): void
    {
        $owner = create_user(['can_create_static_jams' => false]);
        $staticJam = StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby']);

        $this->deleteAs('api/jam/static/lobby', [], $owner)->assertNoContent();

        self::assertModelMissing($staticJam);
    }

    #[Test]
    public function adminDeletesTheRoomOfAUser(): void
    {
        $staticJam = StaticJam::factory()->createOne(['code' => 'lobby']);

        $this->deleteAs('api/jam/static/lobby', [], create_admin())->assertNoContent();

        self::assertModelMissing($staticJam);
    }

    #[Test]
    public function adminsCannotDeleteTheRoomsOfAnotherOrganization(): void
    {
        $outsider = create_user(['organization_id' => Organization::factory()]);
        StaticJam::factory()->for($outsider, 'owner')->createOne(['code' => 'lobby']);

        $this->deleteAs('api/jam/static/lobby', [], create_admin())->assertForbidden();
    }

    #[Test]
    public function adminDeactivatesARoomAndOpensItAgain(): void
    {
        $staticJam = StaticJam::factory()->createOne(['code' => 'lobby']);
        $session = $staticJam->session;
        $session->participants()->attach(create_user());
        $admin = create_admin();

        $this
            ->patchAs('api/jam/static/lobby', ['is_active' => false], $admin)
            ->assertOk()
            ->assertJsonPath('listeners_count', 0);

        self::assertFalse($session->refresh()->is_active);
        self::assertSame(0, $session->countListeners());
        Event::assertDispatched(JamSessionClosed::class);

        $this->postAs('api/jam/join', ['code' => 'lobby'], $admin)->assertNotFound();
        $this->patchAs('api/jam/static/lobby', ['is_active' => true], $admin)->assertOk();
        $this->postAs('api/jam/join', ['code' => 'lobby'], $admin)->assertOk();
    }

    #[Test]
    public function onlyAdminsDeactivateRooms(): void
    {
        $owner = create_user(['can_create_static_jams' => true]);
        StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby']);

        $this->patchAs('api/jam/static/lobby', ['is_active' => true], $owner)->assertJsonValidationErrors('is_active');
    }

    #[Test]
    public function ownerDeletesTheRoomAndFreesItsCode(): void
    {
        $owner = create_user(['can_create_static_jams' => true, 'max_static_jams' => 1]);
        $staticJam = StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby']);
        $session = $staticJam->session;

        $this->deleteAs('api/jam/static/lobby', [], $owner)->assertNoContent();

        self::assertModelMissing($staticJam);
        self::assertModelMissing($session);
        Event::assertDispatched(JamSessionClosed::class);

        $this->postAs('api/jam/static', ['name' => 'Lobby', 'code' => 'lobby'], $owner)->assertCreated();
    }

    #[Test]
    public function brandingImagesAreStoredReplacedAndRemoved(): void
    {
        $admin = create_admin();
        $disk = ImageStorage::disk();

        $this->postAs(
            'api/jam/static',
            [
                'name' => 'Lobby',
                'code' => 'lobby',
                'logo' => minimal_base64_encoded_image(),
                'og_image' => minimal_base64_encoded_image(),
            ],
            $admin,
        )->assertCreated();

        /** @var StaticJam $staticJam */
        $staticJam = StaticJam::query()->sole();
        ['logo' => $logo, 'og_image' => $ogImage] = $staticJam->only('logo', 'og_image');

        self::assertTrue($disk->exists($logo));
        self::assertTrue($disk->exists($ogImage));

        $this
            ->patchAs('api/jam/static/lobby', ['logo' => minimal_base64_encoded_image(), 'og_image' => ''], $admin)
            ->assertOk()
            ->assertJsonPath('og_image', null);

        self::assertNotSame($logo, $staticJam->refresh()->logo);
        self::assertTrue($disk->exists($staticJam->logo));
        self::assertFalse($disk->exists($logo));
        self::assertFalse($disk->exists($ogImage));

        $this->deleteAs('api/jam/static/lobby', [], $admin)->assertNoContent();

        self::assertFalse($disk->exists($staticJam->logo));
    }

    #[Test]
    public function imagesAlreadyOnTheServerCannotBePickedByPath(): void
    {
        $path = tempnam(sys_get_temp_dir(), 'koel');
        File::put($path, base64_decode(Str::after(minimal_base64_encoded_image(), 'base64,'), true));

        $this->postAs(
            'api/jam/static',
            ['name' => 'Lobby', 'logo' => $path],
            create_admin(),
        )->assertJsonValidationErrors('logo');

        File::delete($path);
    }

    #[Test]
    public function usersListTheirOwnRoomsWithTheirLimit(): void
    {
        $user = create_user(['can_create_static_jams' => true, 'max_static_jams' => 3]);
        StaticJam::factory()->for($user, 'owner')->createMany([['name' => 'B'], ['name' => 'A']]);
        StaticJam::factory()->createOne();

        $this
            ->getAs('api/jam/static', $user)
            ->assertOk()
            ->assertJsonStructure([
                'quota' => StaticJamQuotaResource::JSON_STRUCTURE,
                'static_jams' => ['*' => StaticJamResource::JSON_STRUCTURE],
            ])
            ->assertJsonPath('quota', ['can_create_static_jams' => true, 'max_static_jams' => 3, 'used' => 2])
            ->assertJsonPath('static_jams.*.name', ['A', 'B']);
    }

    #[Test]
    public function adminListsEveryRoomOfTheOrganization(): void
    {
        StaticJam::factory()->createMany(2);
        StaticJam::factory()->for(create_user(['organization_id' => Organization::factory()]), 'owner')->createOne();

        $this->getAs('api/jam/admin/static', create_admin())->assertOk()->assertJsonCount(2);
    }

    #[Test]
    public function usersCannotListTheRoomsOfOthers(): void
    {
        $this->getAs('api/jam/admin/static', create_user(['can_create_static_jams' => true]))->assertForbidden();
    }

    #[Test]
    public function ownerSeesWhatTheRoomPlays(): void
    {
        $staticJam = StaticJam::factory()->createOne(['code' => 'lobby']);

        $this
            ->getAs('api/jam/static/lobby', $staticJam->owner)
            ->assertOk()
            ->assertJsonPath('playback.is_playing', false);
    }

    #[Test]
    public function anyoneWithTheLinkSeesTheRoomBeforeJoining(): void
    {
        StaticJam::factory()->createOne(['code' => 'lobby', 'name' => 'Lobby']);

        $this->getJson('api/jam/static/lobby/preview')->assertOk()->assertJsonPath('name', 'Lobby');
    }

    #[Test]
    public function deactivatedRoomsHaveNothingToShowBeforeJoining(): void
    {
        StaticJam::factory()->inactive()->createOne(['code' => 'lobby']);

        $this->getJson('api/jam/static/lobby/preview')->assertNotFound();
    }

    #[Test]
    public function deletingAUserClosesTheirRoomsAndReturnsTheOnesTheyHost(): void
    {
        $user = create_user();
        $ownRoom = StaticJam::factory()->for($user, 'owner')->createOne();
        $hostedRoom = StaticJam::factory()->createOne();
        $hostedRoom->session->update(['host_id' => $user->id]);

        $user->delete();

        self::assertModelMissing($ownRoom);
        self::assertTrue($hostedRoom->session()->sole()->isHostedBy($hostedRoom->owner));
        Event::assertDispatched(JamSessionClosed::class);
    }
}
