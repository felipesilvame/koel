<?php

declare(strict_types=1);

namespace App\Jam\Enums;

/**
 * Koel's built-in themes, as `resources/assets/js/config/themes.ts` lists them. A room can't use a custom
 * theme, which only its creator can load.
 */
enum RoomTheme: string
{
    case CLASSIC = 'classic';
    case KAMELEON = 'kameleon';
    case MONO = 'mono';
    case VIOLET = 'violet';
    case OAK = 'oak';
    case SLATE = 'slate';
    case MADISON = 'madison';
    case ASTRONAUT = 'astronaut';
    case CHOCOLATE = 'chocolate';
    case LAURA = 'laura';
    case DAWN = 'dawn';
    case ROSE_PETALS = 'rose-petals';
    case PURPLE_WAVES = 'purple-waves';
    case POP_CULTURE = 'pop-culture';
    case JUNGLE = 'jungle';
    case MOUNTAINS = 'mountains';
    case PINES = 'pines';
    case NEMO = 'nemo';
    case CAT = 'cat';
}
