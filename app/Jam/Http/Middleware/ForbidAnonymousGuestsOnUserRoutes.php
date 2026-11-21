<?php

declare(strict_types=1);

namespace App\Jam\Http\Middleware;

use App\Http\Middleware\Authenticate;
use App\Jam\Models\AnonymousGuest;
use Closure;
use Illuminate\Contracts\Auth\Factory as AuthFactory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/**
 * Koel's own routes answer a token they don't know with 401, and the frontend logs out on a 401. An
 * anonymous guest's token is valid, just not for them, so they get a 403 instead and stay in their Jam.
 */
class ForbidAnonymousGuestsOnUserRoutes
{
    public function __construct(
        private readonly AuthFactory $auth,
    ) {}

    /**
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        abort_if(
            self::requiresAccount($request) && $this->isAnonymousGuest($request),
            Response::HTTP_FORBIDDEN,
            'Anonymous guests can only listen to their Jam.',
        );

        return $next($request);
    }

    private static function requiresAccount(Request $request): bool
    {
        return collect($request->route()?->gatherMiddleware() ?? [])
            ->contains(
                static fn (mixed $middleware): bool => (
                    $middleware === 'auth'
                    || $middleware === Authenticate::class
                    || is_string($middleware) && Str::startsWith($middleware, 'auth:')
                ),
            );
    }

    /**
     * A signed-in user is checked first: that guard has already looked the token up for this request.
     */
    private function isAnonymousGuest(Request $request): bool
    {
        if (!$request->bearerToken() || $this->auth->guard('api')->check()) {
            return false;
        }

        return $this->auth->guard(AnonymousGuest::GUARD)->check();
    }
}
