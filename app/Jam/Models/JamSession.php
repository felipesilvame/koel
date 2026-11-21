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

/**
 * @property int $id
 * @property string $uuid
 * @property string $code The short code people type to join
 * @property int $host_id
 * @property User $host
 * @property string $name
 * @property bool $is_active
 * @property bool $allow_guest_queue
 * @property bool $allow_guest_control
 * @property Collection<array-key, User> $participants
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

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'allow_guest_queue' => 'boolean',
            'allow_guest_control' => 'boolean',
        ];
    }

    public function host(): BelongsTo
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function participants(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'jam_participants')->withTimestamps();
    }

    public function isHostedBy(User $user): bool
    {
        return $this->host_id === $user->id;
    }

    public function hasParticipant(User $user): bool
    {
        return $this->participants()->whereKey($user->id)->exists();
    }

    public function roleOf(User $user): JamRole
    {
        return $this->isHostedBy($user) ? JamRole::HOST : JamRole::GUEST;
    }
}
