<?php

declare(strict_types=1);

namespace App\Jam\Observers;

use App\Jam\Models\StaticJam;
use App\Services\Image\ModelImageObserver;

class StaticJamObserver
{
    private ModelImageObserver $logoObserver;
    private ModelImageObserver $ogImageObserver;

    public function __construct()
    {
        $this->logoObserver = ModelImageObserver::make('logo');
        $this->ogImageObserver = ModelImageObserver::make('og_image');
    }

    public function updating(StaticJam $staticJam): void
    {
        $this->logoObserver->onModelUpdating($staticJam);
        $this->ogImageObserver->onModelUpdating($staticJam);
    }

    public function deleted(StaticJam $staticJam): void
    {
        $this->logoObserver->onModelDeleted($staticJam);
        $this->ogImageObserver->onModelDeleted($staticJam);
    }
}
