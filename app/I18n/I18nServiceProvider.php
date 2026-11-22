<?php

declare(strict_types=1);

namespace App\I18n;

use App\I18n\Http\Middleware\SetUserLocale;
use App\I18n\Values\User\Preferences\LocalePreference;
use App\Values\User\UserPreferences;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Support\ServiceProvider;

class I18nServiceProvider extends ServiceProvider
{
    public function boot(Kernel $kernel): void
    {
        UserPreferences::register(LocalePreference::class);

        $kernel->prependMiddlewareToGroup('api', SetUserLocale::class);
    }
}
