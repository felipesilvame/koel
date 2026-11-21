<?php

declare(strict_types=1);

namespace App\Jam\Enums;

enum JamRole: string
{
    case HOST = 'host';
    case GUEST = 'guest';
    case ANONYMOUS_GUEST = 'anonymous-guest';
}
