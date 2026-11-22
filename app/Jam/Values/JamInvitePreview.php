<?php

declare(strict_types=1);

namespace App\Jam\Values;

/**
 * What a link to a Jam invite shows when it's unfurled by a chat app or a social network.
 */
final readonly class JamInvitePreview
{
    private function __construct(
        public string $code,
        public string $headline,
        public ?string $hostName,
        public ?string $coverFileName,
        public string $title,
        public string $description,
        public string $imageUrl,
        public string $imageAlt,
        public string $pageUrl,
        public string $joinUrl,
    ) {}

    public static function make(
        string $code,
        string $headline,
        ?string $hostName,
        ?string $coverFileName,
        string $title,
        string $description,
        string $imageUrl,
        string $imageAlt,
        string $pageUrl,
        string $joinUrl,
    ): self {
        return new self(
            $code,
            $headline,
            $hostName,
            $coverFileName,
            $title,
            $description,
            $imageUrl,
            $imageAlt,
            $pageUrl,
            $joinUrl,
        );
    }
}
