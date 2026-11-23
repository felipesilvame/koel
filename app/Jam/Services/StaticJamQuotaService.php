<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Enums\Acl\Role;
use App\Jam\Repositories\StaticJamRepository;
use App\Jam\Values\StaticJamQuota;
use App\Models\User;

class StaticJamQuotaService
{
    public function __construct(
        private readonly StaticJamRepository $repository,
    ) {}

    /**
     * Admins need no permission and have no limit. A room that an admin deactivated takes up no slot.
     */
    public function getQuota(User $user): StaticJamQuota
    {
        $isAdmin = $user->role === Role::ADMIN;

        return StaticJamQuota::make(
            canCreate: $isAdmin || $user->can_create_static_jams,
            max: $isAdmin ? null : (int) $user->max_static_jams,
            used: $this->repository->countActiveOwnedBy($user),
        );
    }

    /**
     * Lowering the limit, or taking the permission back, leaves the rooms the user already has in place.
     *
     * @param array{can_create_static_jams?: bool, max_static_jams?: int} $changes
     */
    public function updateQuota(User $user, array $changes): StaticJamQuota
    {
        $user->update($changes);

        return $this->getQuota($user);
    }
}
