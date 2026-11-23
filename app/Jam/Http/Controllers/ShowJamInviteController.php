<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Http\Controllers\IndexController;
use App\Jam\Services\JamInvitePreviewer;
use App\Services\Auth\AuthenticationService;
use App\Services\Auth\ProxyAuthService;
use Illuminate\Http\Request;

/**
 * Chat apps and social networks never see the part of a link after `#`, so an invite is a server route that
 * carries the preview tags. With clean URLs it serves the app itself; otherwise a page that sends people on.
 */
class ShowJamInviteController extends Controller
{
    public function __invoke(
        string $code,
        Request $request,
        JamInvitePreviewer $previewer,
        IndexController $index,
        ProxyAuthService $proxyAuthService,
        AuthenticationService $auth,
        bool $isStatic = false,
    ) {
        $preview = $previewer->preview($code, $isStatic);

        if (config('koel.clean_urls.enabled')) {
            return $index($request, $proxyAuthService, $auth)->with('preview', $preview);
        }

        return view('jam.invite', ['preview' => $preview]);
    }
}
