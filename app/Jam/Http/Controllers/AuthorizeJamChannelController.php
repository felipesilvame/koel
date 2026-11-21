<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Requests\AuthorizeJamChannelRequest;
use Illuminate\Support\Facades\Broadcast;

/**
 * Koel's own `broadcasting/auth` is for signed-in users only, so anonymous guests join a Jam's presence
 * channel through this one.
 */
class AuthorizeJamChannelController extends Controller
{
    public function __invoke(AuthorizeJamChannelRequest $request)
    {
        return Broadcast::auth($request);
    }
}
