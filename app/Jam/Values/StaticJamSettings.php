<?php

declare(strict_types=1);

namespace App\Jam\Values;

use Illuminate\Contracts\Support\Arrayable;
use Illuminate\Support\Arr;

/**
 * How a static Jam's room behaves, stored as JSON so that a new setting needs no migration: a setting the
 * stored JSON doesn't have yet takes its default.
 *
 * @implements Arrayable<string, bool>
 */
final readonly class StaticJamSettings implements Arrayable
{
    private function __construct(
        public bool $allowGuestQueue,
        public bool $allowGuestControl,
        public bool $allowAnonymousGuests,
        public bool $autoPauseWhenEmpty,
    ) {}

    public static function make(
        bool $allowGuestQueue = true,
        bool $allowGuestControl = false,
        bool $allowAnonymousGuests = true,
        bool $autoPauseWhenEmpty = true,
    ): self {
        return new self(
            allowGuestQueue: $allowGuestQueue,
            allowGuestControl: $allowGuestControl,
            allowAnonymousGuests: $allowAnonymousGuests,
            autoPauseWhenEmpty: $autoPauseWhenEmpty,
        );
    }

    /** @param array<string, mixed> $settings */
    public static function fromArray(array $settings): self
    {
        return self::make(
            allowGuestQueue: (bool) Arr::get($settings, 'allow_guest_queue', true),
            allowGuestControl: (bool) Arr::get($settings, 'allow_guest_control', false),
            allowAnonymousGuests: (bool) Arr::get($settings, 'allow_anonymous_guests', true),
            autoPauseWhenEmpty: (bool) Arr::get($settings, 'auto_pause_when_empty', true),
        );
    }

    /** @param array<string, bool> $changes Only the settings that change */
    public function merge(array $changes): self
    {
        return self::fromArray([...$this->toArray(), ...$changes]);
    }

    /** @inheritdoc */
    public function toArray(): array
    {
        return [
            'allow_guest_queue' => $this->allowGuestQueue,
            'allow_guest_control' => $this->allowGuestControl,
            'allow_anonymous_guests' => $this->allowAnonymousGuests,
            'auto_pause_when_empty' => $this->autoPauseWhenEmpty,
        ];
    }
}
