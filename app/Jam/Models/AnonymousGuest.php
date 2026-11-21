<?php

declare(strict_types=1);

namespace App\Jam\Models;

use Carbon\Carbon;
use Database\Factories\AnonymousGuestFactory;
use Illuminate\Auth\Authenticatable;
use Illuminate\Contracts\Auth\Access\Authorizable as AuthorizableContract;
use Illuminate\Contracts\Auth\Authenticatable as AuthenticatableContract;
use Illuminate\Database\Eloquent\Attributes\RouteKey;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Attributes\Unguarded;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\Access\Authorizable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Someone without an account who listens to one Jam. They exist only while they are in it: leaving, being
 * removed, or the Jam ending deletes them and their tokens.
 *
 * @property int $id
 * @property string $public_id
 * @property int $jam_session_id
 * @property JamSession $session
 * @property string $name
 * @property-read string $avatar
 * @property Carbon $created_at
 * @property Carbon $updated_at
 *
 * @method static AnonymousGuestFactory factory(...$parameters)
 */
#[Table('jam_anonymous_guests')]
#[RouteKey('public_id')]
#[Unguarded]
#[UseFactory(AnonymousGuestFactory::class)]
class AnonymousGuest extends Model implements AuthenticatableContract, AuthorizableContract
{
    use Authenticatable;
    use Authorizable;
    use HasApiTokens;
    use HasFactory;

    /** The only ability of an anonymous guest's token: it opens the Jam's listener routes and nothing else. */
    public const string TOKEN_ABILITY = 'jam:listen';

    public const string GUARD = 'jam-guest';

    public const string MORPH_ALIAS = 'jam-anonymous-guest';

    public function session(): BelongsTo
    {
        return $this->belongsTo(JamSession::class, 'jam_session_id');
    }

    /**
     * Guests have no email, so the random public id seeds the generated avatar instead.
     */
    protected function avatar(): Attribute
    {
        return Attribute::get(fn (): string => gravatar($this->public_id))->shouldCache();
    }

    /**
     * Users are identified on the presence channel by their numeric id, which a guest's own id could collide
     * with, so guests use their public id there.
     */
    public function getAuthIdentifierForBroadcasting(): string
    {
        return $this->public_id;
    }
}
