<?php

declare(strict_types=1);

namespace App\Jam\Repositories;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Models\User;
use App\Repositories\Repository;
use Illuminate\Database\Eloquent\Builder;

/**
 * @extends Repository<JamSession>
 */
class JamSessionRepository extends Repository
{
    public function findActiveByCode(string $code): ?JamSession
    {
        return JamSession::query()->where('code', strtoupper($code))->where('is_active', true)->first();
    }

    public function findActiveForUser(User $user): ?JamSession
    {
        return JamSession::query()
            ->where('is_active', true)
            ->whereHas('participants', static fn (Builder $query) => $query->whereKey($user->id))
            ->latest('id')
            ->first();
    }

    public function findActiveForListener(User|AnonymousGuest $listener): ?JamSession
    {
        if ($listener instanceof User) {
            return $this->findActiveForUser($listener);
        }

        return JamSession::query()->whereKey($listener->jam_session_id)->where('is_active', true)->first();
    }

    public function isCodeTaken(string $code): bool
    {
        return JamSession::query()->where('code', $code)->exists();
    }
}
