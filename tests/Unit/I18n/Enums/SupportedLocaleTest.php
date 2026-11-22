<?php

declare(strict_types=1);

namespace Tests\Unit\I18n\Enums;

use App\I18n\Enums\SupportedLocale;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class SupportedLocaleTest extends TestCase
{
    /** @return array<string, array{string}> */
    public static function provideNonEnglishLocales(): array
    {
        $locales = array_filter(SupportedLocale::values(), static fn (string $locale) => $locale !== 'en');

        return array_combine($locales, array_map(static fn (string $locale) => [$locale], $locales));
    }

    #[Test]
    #[DataProvider('provideNonEnglishLocales')]
    public function everyLocaleHasItsOwnServerMessages(string $locale): void
    {
        self::assertNotSame(__('auth.failed', locale: 'en'), __('auth.failed', locale: $locale));
        self::assertNotSame(__('jam.code_not_found', locale: 'en'), __('jam.code_not_found', locale: $locale));
        self::assertNotSame(
            __('validation.required', ['attribute' => 'x'], $locale),
            __('validation.required', ['attribute' => 'x'], 'en'),
        );
        self::assertNotSame('Hello!', __('Hello!', locale: $locale));
    }
}
