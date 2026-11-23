<?php

declare(strict_types=1);

namespace App\Jam\Repositories;

use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Repositories\Repository;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Collection;

/**
 * @extends Repository<AnonymousGuest>
 */
class AnonymousGuestRepository extends Repository
{
    public function findOneByPublicId(string $publicId): ?AnonymousGuest
    {
        return $this->findOneBy(['public_id' => $publicId]);
    }

    /** @return Collection<array-key, AnonymousGuest> */
    public function getLastSeenBefore(JamSession $session, CarbonInterface $time): Collection
    {
        return AnonymousGuest::query()
            ->with('session')
            ->whereBelongsTo($session, 'session')
            ->where('updated_at', '<', $time)
            ->get();
    }
}
