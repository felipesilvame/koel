<?php

declare(strict_types=1);

namespace Tests\Feature\I18n;

use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

use function Tests\create_user;

class LocalePreferenceTest extends TestCase
{
    #[Test]
    public function saveTheLanguagePreference(): void
    {
        $user = create_user();

        $this->patchAs('api/me/preferences', ['key' => 'locale', 'value' => 'es'], $user)->assertNoContent();

        self::assertSame('es', $user->refresh()->preferences->locale);
    }
}
