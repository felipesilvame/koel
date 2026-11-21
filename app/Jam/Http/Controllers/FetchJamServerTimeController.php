<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;

/**
 * Players sample this to estimate how far their clock is from the server's.
 */
class FetchJamServerTimeController extends Controller
{
    public function __invoke()
    {
        return response()->json(['server_time_ms' => now()->getTimestampMs()]);
    }
}
