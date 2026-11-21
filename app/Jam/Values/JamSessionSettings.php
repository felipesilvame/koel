<?php

declare(strict_types=1);

namespace App\Jam\Values;

/**
 * A partial set of session settings: a null field leaves that setting as it is.
 */
final readonly class JamSessionSettings
{
    private function __construct(
        public ?string $name,
        public ?bool $allowGuestQueue,
        public ?bool $allowGuestControl,
        public ?bool $allowAnonymousGuests,
    ) {}

    public static function make(
        ?string $name = null,
        ?bool $allowGuestQueue = null,
        ?bool $allowGuestControl = null,
        ?bool $allowAnonymousGuests = null,
    ): self {
        return new self(
            name: $name,
            allowGuestQueue: $allowGuestQueue,
            allowGuestControl: $allowGuestControl,
            allowAnonymousGuests: $allowAnonymousGuests,
        );
    }

    /**
     * @return array{name?: string, allow_guest_queue?: bool, allow_guest_control?: bool, allow_anonymous_guests?: bool}
     */
    public function toAttributes(): array
    {
        return array_filter(
            [
                'name' => $this->name,
                'allow_guest_queue' => $this->allowGuestQueue,
                'allow_guest_control' => $this->allowGuestControl,
                'allow_anonymous_guests' => $this->allowAnonymousGuests,
            ],
            static fn (string|bool|null $value): bool => $value !== null,
        );
    }
}
