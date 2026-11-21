<?php

declare(strict_types=1);

namespace App\Jam\Http\Middleware;

use App\Jam\Models\AnonymousGuest;
use App\Models\User;
use Illuminate\Auth\Middleware\Authenticate;

/**
 * Lets in whoever listens to a Jam: a signed-in user with a full token, or an anonymous guest with a
 * guest token. Whichever guard recognizes the request becomes the default one for the rest of it.
 *
 * Guards can be narrowed down as middleware parameters, e.g. `jam.listener:jam-guest`.
 */
class AuthenticateJamListener extends Authenticate
{
    private const array REQUIRED_TOKEN_ABILITIES = [
        'api' => '*',
        AnonymousGuest::GUARD => AnonymousGuest::TOKEN_ABILITY,
    ];

    /** @inheritdoc */
    protected function authenticate($request, array $guards): void
    {
        $guards = $guards ?: array_keys(self::REQUIRED_TOKEN_ABILITIES);

        foreach ($guards as $guard) {
            $listener = $this->auth->guard($guard)->user();

            if (self::carriesRequiredAbility($listener, $guard)) {
                $this->auth->shouldUse($guard);

                return;
            }
        }

        $this->unauthenticated($request, $guards);
    }

    private static function carriesRequiredAbility(mixed $listener, string $guard): bool
    {
        if (!$listener instanceof User && !$listener instanceof AnonymousGuest) {
            return false;
        }

        return $listener->tokenCan(self::REQUIRED_TOKEN_ABILITIES[$guard]);
    }
}
