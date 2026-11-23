<?php

declare(strict_types=1);

namespace App\Jam\Http\Controllers;

use App\Http\Controllers\Controller;
use App\Jam\Http\Resources\StaticJamPreviewResource;
use App\Jam\Models\StaticJam;
use Illuminate\Http\Response;

class FetchStaticJamPreviewController extends Controller
{
    public function __invoke(StaticJam $staticJam)
    {
        abort_unless($staticJam->is_active, Response::HTTP_NOT_FOUND, __('jam.code_not_found'));

        return StaticJamPreviewResource::make($staticJam);
    }
}
