<?php

declare(strict_types=1);

namespace App\Jam\Repositories;

use App\Jam\Models\AnonymousGuest;
use App\Repositories\Repository;

/**
 * @extends Repository<AnonymousGuest>
 */
class AnonymousGuestRepository extends Repository
{
    public function findOneByPublicId(string $publicId): ?AnonymousGuest
    {
        return $this->findOneBy(['public_id' => $publicId]);
    }
}
