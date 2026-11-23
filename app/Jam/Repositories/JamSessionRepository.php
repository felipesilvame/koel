<?php

declare(strict_types=1);

namespace App\Jam\Repositories;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Models\User;
use App\Repositories\Repository;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/**
 * @extends Repository<JamSession>
 */
class JamSessionRepository extends Repository
{
    public function findActiveByCode(string $code): ?JamSession
    {
        return JamSession::query()->whereIn('code', self::spellings($code))->where('is_active', true)->first();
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
        return JamSession::query()->whereIn('code', self::spellings($code))->exists();
    }

    /** @return Collection<array-key, User> */
    public function getParticipantsLastSeenBefore(JamSession $session, CarbonInterface $time): Collection
    {
        return $session->participants()->wherePivot('updated_at', '<', $time)->get();
    }

    /** @return Collection<array-key, JamSession> */
    public function getStaticHostedBy(User $user): Collection
    {
        return JamSession::query()
            ->with('staticJam')
            ->whereNotNull('static_jam_id')
            ->where('host_id', $user->id)
            ->get();
    }

    /**
     * Generated codes are in uppercase and static ones in lowercase, but people may type either as they like.
     *
     * @return list<string>
     */
    private static function spellings(string $code): array
    {
        return [strtoupper($code), strtolower($code)];
    }
}
