<?php

declare(strict_types=1);

namespace App\I18n\Enums;

enum SupportedLocale: string
{
    case EN = 'en';
    case ES = 'es';

    /** @return list<string> */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
