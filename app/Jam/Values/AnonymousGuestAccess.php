<?php

declare(strict_types=1);

namespace App\Jam\Values;

use App\Jam\Models\AnonymousGuest;
use SensitiveParameter;

/**
 * A guest who just joined, with the token that lets them listen. The token can't be read back later.
 */
final readonly class AnonymousGuestAccess
{
    private function __construct(
        public AnonymousGuest $guest,
        #[SensitiveParameter]
        public string $plainTextToken,
    ) {}

    public static function make(AnonymousGuest $guest, #[SensitiveParameter] string $plainTextToken): self
    {
        return new self(guest: $guest, plainTextToken: $plainTextToken);
    }
}
