<?php

declare(strict_types=1);

namespace App\Jam\Repositories;

use App\Jam\Models\StaticJam;
use App\Models\Organization;
use App\Models\User;
use App\Repositories\Repository;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * @extends Repository<StaticJam>
 */
class StaticJamRepository extends Repository
{
    /** @return Collection<array-key, StaticJam> */
    public function getAllOwnedBy(User $user): Collection
    {
        return self::queryWithRoom()->whereBelongsTo($user, 'owner')->orderBy('name')->get();
    }

    /** @return Collection<array-key, StaticJam> */
    public function getAllInOrganization(Organization $organization): Collection
    {
        return self::queryWithRoom()
            ->whereHas('owner', static fn (Builder $query) => $query->whereBelongsTo($organization))
            ->orderBy('name')
            ->get();
    }

    public function countActiveOwnedBy(User $user): int
    {
        return StaticJam::query()->whereBelongsTo($user, 'owner')->where('is_active', true)->count();
    }

    /** @return Builder<StaticJam> */
    private static function queryWithRoom(): Builder
    {
        return StaticJam::query()->with(['owner', 'session.participants', 'session.anonymousGuests']);
    }
}
