<?php

declare(strict_types=1);

namespace App\I18n\Values\User\Preferences;

use App\I18n\Enums\SupportedLocale;
use App\Values\User\Preferences\Preference;
use Webmozart\Assert\Assert;

class LocalePreference extends Preference
{
    public function getDefaultValue(): string
    {
        return SupportedLocale::EN->value;
    }

    public function assert(): void
    {
        Assert::oneOf($this->value, SupportedLocale::values());
    }
}
