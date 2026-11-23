<?php

declare(strict_types=1);

namespace App\Jam\Values;

/**
 * Where an invite to a Jam leads. A static Jam's link is told apart by its path, and its code is in lowercase.
 */
final readonly class JamInviteLink
{
    private function __construct(
        public string $code,
        private string $pageRoute,
        private string $imageRoute,
        private string $clientPath,
    ) {}

    public static function make(string $code, bool $isStatic): self
    {
        return $isStatic
            ? new self(
                code: strtolower($code),
                pageRoute: 'jam.static',
                imageRoute: 'jam.static-preview-image',
                clientPath: 'jam/s',
            )
            : new self(
                code: strtoupper($code),
                pageRoute: 'jam.join',
                imageRoute: 'jam.preview-image',
                clientPath: 'jam/join',
            );
    }

    public function pageUrl(): string
    {
        return route($this->pageRoute, ['code' => $this->code]);
    }

    /**
     * @param string $version Changes along with the image, so that no one is shown an old one
     */
    public function imageUrl(string $version): string
    {
        return route($this->imageRoute, ['code' => $this->code, 'v' => $version]);
    }

    public function joinUrl(): string
    {
        return client_url("$this->clientPath/$this->code");
    }
}
