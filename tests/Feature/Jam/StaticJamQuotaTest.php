<?php

namespace Tests\Feature\Jam;

use App\Jam\Models\StaticJam;
use App\Models\Organization;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_admin;
use function Tests\create_user;

class StaticJamQuotaTest extends TestCase
{
    #[Test]
    public function usersStartWithoutPermissionAndAnUnusedLimitOfOne(): void
    {
        $user = create_user();

        $this
            ->getAs("api/jam/admin/users/$user->public_id/static-quota", create_admin())
            ->assertOk()
            ->assertExactJson(['can_create_static_jams' => false, 'max_static_jams' => 1, 'used' => 0]);
    }

    #[Test]
    public function adminAuthorizesAUserAndRaisesTheirLimit(): void
    {
        $user = create_user();

        $this
            ->patchAs(
                "api/jam/admin/users/$user->public_id/static-quota",
                [
                    'can_create_static_jams' => true,
                    'max_static_jams' => 3,
                ],
                create_admin(),
            )
            ->assertOk()
            ->assertExactJson(['can_create_static_jams' => true, 'max_static_jams' => 3, 'used' => 0]);

        self::assertTrue($user->refresh()->can_create_static_jams);
        self::assertSame(3, $user->max_static_jams);
    }

    #[Test]
    public function loweringTheLimitKeepsTheRoomsAlreadyThere(): void
    {
        $user = create_user(['can_create_static_jams' => true, 'max_static_jams' => 3]);
        StaticJam::factory()->for($user, 'owner')->createMany(2);

        $this
            ->patchAs("api/jam/admin/users/$user->public_id/static-quota", ['max_static_jams' => 1], create_admin())
            ->assertOk()
            ->assertExactJson(['can_create_static_jams' => true, 'max_static_jams' => 1, 'used' => 2]);

        self::assertSame(2, $user->staticJams()->where('is_active', true)->count());
    }

    #[Test]
    public function usersCannotAuthorizeThemselves(): void
    {
        $user = create_user();

        $this->patchAs(
            "api/jam/admin/users/$user->public_id/static-quota",
            [
                'can_create_static_jams' => true,
            ],
            $user,
        )->assertForbidden();

        self::assertFalse($user->refresh()->can_create_static_jams);
    }

    #[Test]
    public function adminsCannotAuthorizeUsersOfAnotherOrganization(): void
    {
        $outsider = create_user(['organization_id' => Organization::factory()]);

        $this->patchAs(
            "api/jam/admin/users/$outsider->public_id/static-quota",
            [
                'can_create_static_jams' => true,
            ],
            create_admin(),
        )->assertForbidden();
    }
}
