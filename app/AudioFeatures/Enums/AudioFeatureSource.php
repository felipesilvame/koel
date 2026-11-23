<?php

declare(strict_types=1);

namespace App\AudioFeatures\Enums;

/**
 * Where a song's audio features came from. Today only the local worker writes any.
 */
enum AudioFeatureSource: string
{
    case ANNAS_ARCHIVE = 'annas_archive';
    case LOCAL_WORKER = 'local_worker';
    case MANUAL = 'manual';
}
