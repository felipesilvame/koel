<?php

declare(strict_types=1);

namespace App\AudioFeatures;

use App\AudioFeatures\Console\Commands\AnalyzeMissingFeaturesCommand;
use App\AudioFeatures\Http\Middleware\EnsureAudioFeaturesEnabled;
use App\AudioFeatures\Listeners\QueueNewSong;
use App\AudioFeatures\Listeners\QueueSongsWithoutFeaturesPostScan;
use App\Events\MediaScanCompleted;
use App\Hooks\Filter;
use App\Models\Song;
use Illuminate\Contracts\Events\Dispatcher;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;

class AudioFeaturesServiceProvider extends ServiceProvider
{
    public function boot(Router $router, Dispatcher $events): void
    {
        $router->aliasMiddleware('audio-features.enabled', EnsureAudioFeaturesEnabled::class);

        $this->commands([AnalyzeMissingFeaturesCommand::class]);

        self::listenForSongsToAnalyze($events);
        self::announceToFrontend();
        $this->registerRoutes();

        require base_path('routes/audio-features-channels.php');
    }

    /**
     * `Song::observe()` would boot the model along with the application, when whether to audit songs is yet to
     * be settled, and a model that boots with auditing off is never audited.
     */
    private static function listenForSongsToAnalyze(Dispatcher $events): void
    {
        $events->listen('eloquent.created: ' . Song::class, QueueNewSong::class);
        $events->listen(MediaScanCompleted::class, QueueSongsWithoutFeaturesPostScan::class);
    }

    private static function announceToFrontend(): void
    {
        add_filter(Filter::INITIAL_DATA_FETCHED, static fn (array $data): array => [
            ...$data,
            'uses_audio_features' => config('audio-features.enabled'),
        ]);
    }

    private function registerRoutes(): void
    {
        if ($this->app->routesAreCached()) {
            return;
        }

        Route::prefix('api')->middleware('api')->group(base_path('routes/audio-features.php'));
    }
}
