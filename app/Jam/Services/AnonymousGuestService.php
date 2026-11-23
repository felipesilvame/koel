<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Helpers\Uuid;
use App\Jam\Events\JamSessionUpdated;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use App\Jam\Values\AnonymousGuestAccess;
use Illuminate\Container\Attributes\Config;

class AnonymousGuestService
{
    public function __construct(
        private readonly StaticJamRoomKeeper $roomKeeper,
        #[Config('app.name')]
        private readonly string $tokenName,
    ) {}

    public function join(JamSession $session, string $name): AnonymousGuestAccess
    {
        /** @var AnonymousGuest $guest */
        $guest = $session
            ->anonymousGuests()
            ->create([
                'public_id' => Uuid::generate(),
                'name' => $name,
            ]);

        $token = $guest->createToken($this->tokenName, [AnonymousGuest::TOKEN_ABILITY]);

        $this->roomKeeper->welcome($session, $guest);
        self::announceChanges($session);

        return AnonymousGuestAccess::make(guest: $guest, plainTextToken: $token->plainTextToken);
    }

    public function remove(AnonymousGuest $guest): void
    {
        $session = $guest->session;

        self::forget($guest);
        $this->roomKeeper->standByIfEmpty($session);
        self::announceChanges($session);
    }

    /**
     * Remove every anonymous guest without announcing it, for when the session announces its own change.
     */
    public function removeAllFrom(JamSession $session): void
    {
        $session->anonymousGuests->each(self::forget(...));
        $session->unsetRelation('anonymousGuests');
    }

    private static function forget(AnonymousGuest $guest): void
    {
        $guest->tokens()->delete();
        $guest->delete();
    }

    private static function announceChanges(JamSession $session): void
    {
        event(new JamSessionUpdated($session->refresh()));
    }
}
