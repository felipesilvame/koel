<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Services\JamInviteImageRenderer;
use App\Jam\Services\JamInvitePreviewer;

class ShowJamInviteImageController extends Controller
{
    public function __invoke(string $code, JamInvitePreviewer $previewer, JamInviteImageRenderer $renderer)
    {
        return response($renderer->render($previewer->preview($code)), headers: [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
