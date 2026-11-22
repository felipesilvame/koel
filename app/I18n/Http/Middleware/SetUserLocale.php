<?php

declare(strict_types=1);

namespace App\I18n\Http\Middleware;

use App\I18n\Enums\SupportedLocale;
use App\Models\User;
use Closure;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Validation errors and other server messages follow the user's language preference. Requests without a
 * user (the login screen, anonymous Jam guests) follow the language the frontend sends in `Accept-Language`.
 */
class SetUserLocale
{
    public function __construct(
        private readonly Application $app,
    ) {}

    /**
     * @param Closure(Request): Response $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $this->app->setLocale(self::resolveLocale($request));

        return $next($request);
    }

    private static function resolveLocale(Request $request): string
    {
        $user = $request->user();

        if ($user instanceof User) {
            return $user->preferences->locale;
        }

        return $request->getPreferredLanguage(SupportedLocale::values()) ?? SupportedLocale::EN->value;
    }
}
