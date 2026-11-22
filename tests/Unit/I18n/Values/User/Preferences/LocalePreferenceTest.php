<?php

declare(strict_types=1);

namespace Tests\Unit\I18n\Values\User\Preferences;

use App\I18n\Values\User\Preferences\LocalePreference;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;
use Webmozart\Assert\InvalidArgumentException;

class LocalePreferenceTest extends TestCase
{
    #[Test]
    public function defaultToEnglish(): void
    {
        self::assertSame('en', LocalePreference::make(null)->getValue());
    }

    #[Test]
    public function rejectAnUnsupportedLocale(): void
    {
        $this->expectException(InvalidArgumentException::class);

        LocalePreference::make('ja');
    }

    #[Test]
    public function acceptEverySupportedLocale(): void
    {
        foreach (['es', 'zh', 'pt', 'fr', 'it', 'de'] as $locale) {
            self::assertSame($locale, LocalePreference::make($locale)->getValue());
        }
    }
}
