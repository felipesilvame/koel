<?php

declare(strict_types=1);

namespace App\Jam;

use App\Jam\Http\Middleware\AuthenticateAnonymousGuestStream;
use App\Jam\Http\Middleware\AuthenticateJamListener;
use App\Jam\Http\Middleware\ForbidAnonymousGuestsOnUserRoutes;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Observers\StaticJamOwnerObserver;
use App\Models\User;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Routing\Router;
use Illuminate\Session\Middleware\StartSession;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Illuminate\View\Middleware\ShareErrorsFromSession;

class JamServiceProvider extends ServiceProvider
{
    private const string ANONYMOUS_GUEST_PROVIDER = 'jam-anonymous-guests';

    /** Audio streams need no session, like Koel's own `play` routes. */
    private const array SESSION_MIDDLEWARE = [
        StartSession::class,
        ShareErrorsFromSession::class,
        PreventRequestForgery::class,
    ];

    /**
     * Anonymous guests authenticate with Sanctum tokens too, on a guard of their own: Sanctum's `api`
     * guard only accepts tokens that belong to users.
     */
    public function register(): void
    {
        $this->app['config']->set([
            'auth.guards.' . AnonymousGuest::GUARD => [
                'driver' => 'sanctum',
                'provider' => self::ANONYMOUS_GUEST_PROVIDER,
            ],
            'auth.providers.' . self::ANONYMOUS_GUEST_PROVIDER => [
                'driver' => 'eloquent',
                'model' => AnonymousGuest::class,
            ],
        ]);
    }

    public function boot(Router $router): void
    {
        Relation::morphMap([AnonymousGuest::MORPH_ALIAS => AnonymousGuest::class]);

        User::observe(StaticJamOwnerObserver::class);

        $this->registerMiddleware($router);
        $this->registerRoutes();

        require base_path('routes/jam-channels.php');
    }

    /**
     * The guest check is added to the kernel rather than the router, which the kernel overwrites when it
     * syncs, and it runs ahead of `auth`, which would otherwise answer an anonymous guest with a 401.
     */
    private function registerMiddleware(Router $router): void
    {
        $router->aliasMiddleware('jam.listener', AuthenticateJamListener::class);
        $router->aliasMiddleware('jam.stream', AuthenticateAnonymousGuestStream::class);

        $kernel = $this->app->make(Kernel::class);

        $kernel->appendMiddlewareToGroup('api', ForbidAnonymousGuestsOnUserRoutes::class);
        $kernel->prependToMiddlewarePriority(ForbidAnonymousGuestsOnUserRoutes::class);
    }

    private function registerRoutes(): void
    {
        if ($this->app->routesAreCached()) {
            return;
        }

        Route::prefix('api')->middleware('api')->group(base_path('routes/jam.php'));

        Route::middleware('web')->withoutMiddleware(self::SESSION_MIDDLEWARE)->group(base_path('routes/jam-web.php'));
    }
}
