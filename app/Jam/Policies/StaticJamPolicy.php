<?php

declare(strict_types=1);

namespace App\Jam\Policies;

use App\Enums\Acl\Role;
use App\Jam\Models\StaticJam;
use App\Models\User;

/**
 * Users get static Jams only once an admin lets them. When an admin takes that back, their rooms stay open
 * and all they can still do with them is delete them.
 */
class StaticJamPolicy
{
    public function administer(User $user): bool
    {
        return $user->role === Role::ADMIN;
    }

    public function create(User $user): bool
    {
        return $this->administer($user) || (bool) $user->can_create_static_jams;
    }

    public function createForOwner(User $user, User $owner): bool
    {
        return $owner->is($user) ? $this->create($user) : $this->administerForUser($user, $owner);
    }

    public function manageQuota(User $user, User $member): bool
    {
        return $this->administerForUser($user, $member);
    }

    public function view(User $user, StaticJam $staticJam): bool
    {
        return $staticJam->isOwnedBy($user) || $this->administerForUser($user, $staticJam->owner);
    }

    public function update(User $user, StaticJam $staticJam): bool
    {
        return (
            $staticJam->isOwnedBy($user) && $this->create($user)
            || $this->administerForUser($user, $staticJam->owner)
        );
    }

    public function delete(User $user, StaticJam $staticJam): bool
    {
        return $staticJam->isOwnedBy($user) || $this->administerForUser($user, $staticJam->owner);
    }

    private function administerForUser(User $user, User $member): bool
    {
        return $this->administer($user) && $user->organization_id === $member->organization_id;
    }
}
