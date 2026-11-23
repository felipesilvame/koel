<?php

declare(strict_types=1);

namespace App\Jam\Values;

final readonly class StaticJamQuota
{
    /** @param ?int $max Null means there is no limit */
    private function __construct(
        public bool $canCreate,
        public ?int $max,
        public int $used,
    ) {}

    public static function make(bool $canCreate, ?int $max, int $used): self
    {
        return new self(canCreate: $canCreate, max: $max, used: $used);
    }

    public function isUsedUp(): bool
    {
        return $this->max !== null && $this->used >= $this->max;
    }
}
