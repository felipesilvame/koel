<?php

declare(strict_types=1);

namespace App\Jam\Models;

use App\Jam\Casts\StaticJamSettingsCast;
use App\Jam\Observers\StaticJamObserver;
use App\Jam\Policies\StaticJamPolicy;
use App\Jam\Values\StaticJamSettings;
use App\Models\User;
use Carbon\Carbon;
use Database\Factories\StaticJamFactory;
use Illuminate\Database\Eloquent\Attributes\ObservedBy;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Unguarded;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Attributes\UsePolicy;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * A permanent Jam: the link, the branding and the rules of a room that stays open whoever comes and goes.
 * The room itself is the one session it owns, which mirrors what it needs from here.
 *
 * @property string $id
 * @property int $user_id
 * @property User $owner
 * @property JamSession $session
 * @property string $code The permanent code, in lowercase
 * @property string $name
 * @property ?string $description
 * @property ?string $theme
 * @property ?string $og_image The file name of the image that link previews show
 * @property ?string $logo The file name of the room's logo
 * @property bool $is_active
 * @property StaticJamSettings $settings
 * @property Carbon $created_at
 * @property Carbon $updated_at
 *
 * @method static StaticJamFactory factory(...$parameters)
 */
#[ObservedBy(StaticJamObserver::class)]
#[RouteKey('code')]
#[Unguarded]
#[UseFactory(StaticJamFactory::class)]
#[UsePolicy(StaticJamPolicy::class)]
class StaticJam extends Model
{
    use HasFactory;
    use HasUlids;

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'settings' => StaticJamSettingsCast::class,
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function session(): HasOne
    {
        return $this->hasOne(JamSession::class);
    }

    public function isOwnedBy(User $user): bool
    {
        return $this->user_id === $user->id;
    }

    /** @return array<string, mixed> */
    public function toSessionAttributes(): array
    {
        return [
            'code' => $this->code,
            'name' => $this->name,
            'is_active' => $this->is_active,
            'allow_guest_queue' => $this->settings->allowGuestQueue,
            'allow_guest_control' => $this->settings->allowGuestControl,
            'allow_anonymous_guests' => $this->settings->allowAnonymousGuests,
        ];
    }
}
