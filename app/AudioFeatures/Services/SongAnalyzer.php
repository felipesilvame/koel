<?php

declare(strict_types=1);

namespace App\AudioFeatures\Services;

use App\AudioFeatures\Values\AudioFeatures;
use App\Models\Song;
use App\Services\SongStorages\Contracts\MustDeleteTemporaryLocalFileAfterUpload;
use App\Services\SongStorages\SongStorageFactory;
use Illuminate\Support\Facades\File;

class SongAnalyzer
{
    public function __construct(
        private readonly AudioFeatureExtractor $extractor,
        private readonly AudioFeatureService $service,
    ) {}

    public function analyzeSong(Song $song): void
    {
        $this->service->markAnalysisAsProcessing($song);
        $this->service->storeAnalyzedFeatures($song, $this->extractFeatures($song));
    }

    private function extractFeatures(Song $song): AudioFeatures
    {
        $storage = SongStorageFactory::make($song->storage);
        $localPath = $storage->getLocalPath($song->path);

        try {
            return $this->extractor->extractFromFile($localPath);
        } finally {
            if ($storage instanceof MustDeleteTemporaryLocalFileAfterUpload) {
                File::delete($localPath);
            }
        }
    }
}
