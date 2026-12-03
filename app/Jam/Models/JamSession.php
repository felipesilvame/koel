<?php

declare(strict_types=1);

namespace App\Jam\Models;

use App\Jam\Enums\JamRole;
use App\Jam\Policies\JamSessionPolicy;
use App\Models\User;
use Carbon\Carbon;
use Database\Factories\JamSessionFactory;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Unguarded;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $id
 * @property string $uuid
 * @property string $code The code people join with: a short generated one, or the permanent one of a static Jam
 * @property ?string $static_jam_id
 * @property ?StaticJam $staticJam The static Jam this session is the room of, if any
 * @property int $host_id
 * @property User $host
 * @property string $name
 * @property bool $is_active
 * @property bool $allow_guest_queue
 * @property bool $allow_guest_control
 * @property bool $allow_anonymous_guests
 * @property Collection<array-key, User> $participants
 * @property Collection<array-key, AnonymousGuest> $anonymousGuests
 * @property Carbon $created_at
 * @property Carbon $updated_at
 *
 * @method static JamSessionFactory factory(...$parameters)
 */
#[RouteKey('uuid')]
#[Unguarded]
#[UseFactory(JamSessionFactory::class)]
#[UsePolicy(JamSessionPolicy::class)]
class JamSession extends Model
{
    use HasFactory;

    /** Players sync at least every half a minute, except that a sleeping device stays silent for longer. */
    public const int LISTENER_TIMEOUT_MINUTES = 30;

    /**
     * A phone that closes the page in the background never says it left, and an anonymous guest can't come back
     * as the same guest anyway: one whose page has stopped syncing for this long is gone.
     */
    public const int ANONYMOUS_GUEST_TIMEOUT_MINUTES = 5;

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'allow_guest_queue' => 'boolean',
            'allow_guest_control' => 'boolean',
            'allow_anonymous_guests' => 'boolean',
        ];
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function staticJam(): BelongsTo
    {
        return $this->belongsTo(StaticJam::class);
    }

    /** @return BelongsToMany<User, $this> */
    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'jam_participants')->withTimestamps();
    }

    /** @return HasMany<AnonymousGuest, $this> */
    public function anonymousGuests(): HasMany
    {
        return $this->hasMany(AnonymousGuest::class, 'jam_session_id');
    }

    public function isHostedBy(User|AnonymousGuest $listener): bool
    {
        return $listener instanceof User && $this->host_id === $listener->id;
    }

    public function isStatic(): bool
    {
        return $this->static_jam_id !== null;
    }

    public function isOwnedBy(User $user): bool
    {
        return (bool) $this->staticJam?->isOwnedBy($user);
    }

    /**
     * Whether a static Jam's room is open with no host in it.
     */
    public function isUnattended(): bool
    {
        return $this->isStatic() && !$this->hasParticipant($this->host);
    }

    public function countListeners(): int
    {
        return $this->participants()->count() + $this->anonymousGuests()->count();
    }

    public function hasParticipant(User $user): bool
    {
        return $this->participants()->whereKey($user->id)->exists();
    }

    public function hasListener(User|AnonymousGuest $listener): bool
    {
        if ($listener instanceof AnonymousGuest) {
            return $listener->jam_session_id === $this->id;
        }

        return $this->hasParticipant($listener);
    }

    public function roleOf(User|AnonymousGuest $listener): JamRole
    {
        if ($listener instanceof AnonymousGuest) {
            return JamRole::ANONYMOUS_GUEST;
        }

        return $this->isHostedBy($listener) ? JamRole::HOST : JamRole::GUEST;
    }
}
