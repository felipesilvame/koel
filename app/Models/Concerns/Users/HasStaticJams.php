<?php

namespace App\Models\Concerns\Users;

use App\Jam\Models\StaticJam;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property bool $can_create_static_jams Whether an admin lets the user have static Jams
 * @property int $max_static_jams
 * @property Collection<array-key, StaticJam> $staticJams
 */
trait HasStaticJams
{
    protected function initializeHasStaticJams(): void
    {
        $this->mergeCasts([
            'can_create_static_jams' => 'boolean',
            'max_static_jams' => 'integer',
        ]);
    }

    public function staticJams(): HasMany
    {
        return $this->hasMany(StaticJam::class);
    }
}
