<?php

declare(strict_types=1);

namespace App\Jam\Values;

final readonly class StaticJamCreateData
{
    /**
     * @param ?string $code Made from the name when there is none
     * @param ?string $logo Image data
     * @param ?string $ogImage Image data
     */
    private function __construct(
        public string $name,
        public ?string $code,
        public ?string $description,
        public ?string $theme,
        public ?string $logo,
        public ?string $ogImage,
        public StaticJamSettings $settings,
    ) {}

    public static function make(
        string $name,
        ?string $code = null,
        ?string $description = null,
        ?string $theme = null,
        ?string $logo = null,
        ?string $ogImage = null,
        ?StaticJamSettings $settings = null,
    ): self {
        return new self(
            name: $name,
            code: $code,
            description: $description,
            theme: $theme,
            logo: $logo,
            ogImage: $ogImage,
            settings: $settings ?? StaticJamSettings::make(),
        );
    }
}
