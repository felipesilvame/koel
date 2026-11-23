<?php

declare(strict_types=1);

namespace App\Jam\Values;

final readonly class StaticJamUpdateData
{
    /**
     * @param array{name?: string, code?: string, description?: ?string, theme?: ?string, is_active?: bool} $attributes Only the ones that change
     * @param array<string, bool> $settings Only the ones that change
     * @param ?string $logo Image data; null keeps the current logo and an empty string removes it
     * @param ?string $ogImage Image data; null keeps the current image and an empty string removes it
     */
    private function __construct(
        public array $attributes,
        public array $settings,
        public ?string $logo,
        public ?string $ogImage,
    ) {}

    /**
     * @param array{name?: string, code?: string, description?: ?string, theme?: ?string, is_active?: bool} $attributes
     * @param array<string, bool> $settings
     */
    public static function make(
        array $attributes = [],
        array $settings = [],
        ?string $logo = null,
        ?string $ogImage = null,
    ): self {
        return new self(attributes: $attributes, settings: $settings, logo: $logo, ogImage: $ogImage);
    }
}
