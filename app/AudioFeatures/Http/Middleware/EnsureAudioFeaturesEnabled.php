<?php

declare(strict_types=1);

namespace App\AudioFeatures\Http\Middleware;

use Closure;
use Illuminate\Container\Attributes\Config;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAudioFeaturesEnabled
{
    public function __construct(
        #[Config('audio-features.enabled')]
        private readonly bool $enabled,
    ) {}

    /** @param Closure(Request): Response $next */
    public function handle(Request $request, Closure $next): Response
    {
        abort_unless($this->enabled, Response::HTTP_NOT_FOUND);

        return $next($request);
    }
}
