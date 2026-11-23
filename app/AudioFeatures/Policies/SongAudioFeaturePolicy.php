<?php

declare(strict_types=1);

namespace App\AudioFeatures\Policies;

use App\Enums\Acl\Role;
use App\Models\Song;
use App\Models\User;

class SongAudioFeaturePolicy
{
    public function analyze(User $user, Song $song): bool
    {
        return $user->role === Role::ADMIN && !$song->isEpisode() && $user->can('access', $song);
    }
}
