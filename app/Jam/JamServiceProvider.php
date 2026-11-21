<?php

declare(strict_types=1);

namespace App\Jam;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class JamServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        $this->registerRoutes();

        require base_path('routes/jam-channels.php');
    }

    private function registerRoutes(): void
    {
        if ($this->app->routesAreCached()) {
            return;
        }

        Route::prefix('api')->middleware(['api', 'auth'])->group(base_path('routes/jam.php'));
    }
}
