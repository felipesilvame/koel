<?php

declare(strict_types=1);

namespace Tests\Unit\I18n\Http\Middleware;

use App\I18n\Http\Middleware\SetUserLocale;
use App\Models\User;
use App\Values\User\UserPreferences;
use Illuminate\Http\Request;
use PHPUnit\Framework\Attributes\Test;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class SetUserLocaleTest extends TestCase
{
    private function handle(Request $request): void
    {
        app(SetUserLocale::class)->handle($request, static fn () => new Response());
    }

    #[Test]
    public function followTheLanguagePreferenceOfTheUser(): void
    {
        $user = User::factory()->make(['preferences' => UserPreferences::fromArray(['locale' => 'es'])]);
        $request = Request::create('/api/me', server: ['HTTP_ACCEPT_LANGUAGE' => 'en-US']);
        $request->setUserResolver(static fn () => $user);

        $this->handle($request);

        self::assertSame('es', app()->getLocale());
    }

    #[Test]
    public function followTheRequestedLanguageWithoutAUser(): void
    {
        $this->handle(Request::create('/api/me', server: ['HTTP_ACCEPT_LANGUAGE' => 'es-CL,es;q=0.9,en;q=0.8']));

        self::assertSame('es', app()->getLocale());
    }

    #[Test]
    public function fallBackToEnglishForAnUnsupportedLanguage(): void
    {
        app()->setLocale('es');

        $this->handle(Request::create('/api/me', server: ['HTTP_ACCEPT_LANGUAGE' => 'fr-FR,fr;q=0.9']));

        self::assertSame('en', app()->getLocale());
    }
}
