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
    ) {}

    public static function make(
        ?string $name = null,
        ?bool $allowGuestQueue = null,
        ?bool $allowGuestControl = null,
    ): self {
        return new self(name: $name, allowGuestQueue: $allowGuestQueue, allowGuestControl: $allowGuestControl);
    }

    /** @return array{name?: string, allow_guest_queue?: bool, allow_guest_control?: bool} */
    public function toAttributes(): array
    {
        return array_filter(
            [
                'name' => $this->name,
                'allow_guest_queue' => $this->allowGuestQueue,
                'allow_guest_control' => $this->allowGuestControl,
            ],
            static fn (string|bool|null $value): bool => $value !== null,
        );
    }
}
