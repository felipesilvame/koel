<?php

declare(strict_types=1);

namespace App\AudioFeatures\Exceptions;

use RuntimeException;

class AudioFeatureExtractionException extends RuntimeException
{
    public static function analyzerFailed(string $errorOutput): self
    {
        return new self('Audio feature extraction failed: ' . (trim($errorOutput) ?: 'no error output.'));
    }

    public static function unusableOutput(string $reason): self
    {
        return new self("The audio analyzer returned unusable output: $reason");
    }
}
