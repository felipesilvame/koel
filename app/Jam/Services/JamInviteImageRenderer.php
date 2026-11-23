<?php

declare(strict_types=1);

namespace App\Jam\Services;

use App\Jam\Values\JamInvitePreview;
use App\Services\Image\ImageStorage;
use GdImage;

/**
 * Draws the 1200×630 card shown with an invite link: the playing song's cover, the Jam's name and a call to
 * action that carries the code. A static Jam with an image of its own shows that image instead.
 */
class JamInviteImageRenderer
{
    private const int WIDTH = 1200;
    private const int HEIGHT = 630;
    private const int MARGIN = 80;
    private const int COVER_SIZE = 420;
    private const int HEADLINE_MAX_LINES = 3;
    private const int BACKGROUND_BLUR_PASSES = 6;

    public function __construct(
        private readonly ImageStorage $imageStorage,
    ) {}

    public function render(JamInvitePreview $preview): string
    {
        $canvas = imagecreatetruecolor(self::WIDTH, self::HEIGHT);
        $banner = $this->loadImage($preview->bannerFileName);

        if ($banner) {
            self::copyCentered($canvas, $banner);
        } else {
            $this->paintCard($canvas, $preview);
        }

        ob_start();
        imagepng($canvas);

        return (string) ob_get_clean();
    }

    private function paintCard(GdImage $canvas, JamInvitePreview $preview): void
    {
        $cover = $this->loadImage($preview->coverFileName);

        self::paintBackground($canvas, $cover);

        $textLeft = self::MARGIN;

        if ($cover) {
            self::paintCover($canvas, $cover);
            $textLeft = (self::MARGIN * 2) + self::COVER_SIZE;
        }

        self::paintText($canvas, $preview, $textLeft);
    }

    private function loadImage(?string $fileName): ?GdImage
    {
        $bytes = $this->imageStorage->get($fileName);
        $image = $bytes ? rescue(static fn () => imagecreatefromstring($bytes), false, report: false) : false;

        return $image ?: null;
    }

    private static function paintBackground(GdImage $canvas, ?GdImage $cover): void
    {
        if (!$cover) {
            imagefill($canvas, 0, 0, imagecolorallocate($canvas, 24, 24, 27));

            return;
        }

        $tiny = imagecreatetruecolor(intdiv(self::WIDTH, 20), intdiv(self::HEIGHT, 20));

        self::copyCentered($tiny, $cover);

        $blurred = imagescale($tiny, self::WIDTH, self::HEIGHT, IMG_BICUBIC);
        imagecopy($canvas, $blurred, 0, 0, 0, 0, self::WIDTH, self::HEIGHT);

        foreach (range(1, self::BACKGROUND_BLUR_PASSES) as $ignored) {
            imagefilter($canvas, IMG_FILTER_GAUSSIAN_BLUR);
        }
        imagefilledrectangle($canvas, 0, 0, self::WIDTH, self::HEIGHT, imagecolorallocatealpha($canvas, 0, 0, 0, 30));
    }

    private static function paintCover(GdImage $canvas, GdImage $cover): void
    {
        $square = imagecreatetruecolor(self::COVER_SIZE, self::COVER_SIZE);

        self::copyCentered($square, $cover);
        imagecopy(
            $canvas,
            $square,
            self::MARGIN,
            (self::HEIGHT - self::COVER_SIZE) / 2,
            0,
            0,
            self::COVER_SIZE,
            self::COVER_SIZE,
        );
    }

    private static function copyCentered(GdImage $target, GdImage $source): void
    {
        $targetWidth = imagesx($target);
        $targetHeight = imagesy($target);

        $scale = max($targetWidth / imagesx($source), $targetHeight / imagesy($source));
        $cropWidth = min(imagesx($source), (int) ceil($targetWidth / $scale));
        $cropHeight = min(imagesy($source), (int) ceil($targetHeight / $scale));

        imagecopyresampled(
            $target,
            $source,
            0,
            0,
            (int) ((imagesx($source) - $cropWidth) / 2),
            (int) ((imagesy($source) - $cropHeight) / 2),
            $targetWidth,
            $targetHeight,
            $cropWidth,
            $cropHeight,
        );
    }

    private static function paintText(GdImage $canvas, JamInvitePreview $preview, int $left): void
    {
        $white = imagecolorallocate($canvas, 255, 255, 255);
        $muted = imagecolorallocate($canvas, 212, 212, 216);
        $accent = imagecolorallocate($canvas, 255, 59, 107);
        $maxWidth = self::WIDTH - $left - self::MARGIN;

        imagettftext($canvas, 22, 0, $left, 150, $muted, self::fontPath('Bold'), 'LISTENING TOGETHER, LIVE');

        $headlineLines = self::wrap($preview->headline, self::fontPath('Bold'), 60, $maxWidth);
        $baseline = 235;

        foreach ($headlineLines as $line) {
            imagettftext($canvas, 60, 0, $left, $baseline, $white, self::fontPath('Bold'), $line);
            $baseline += 74;
        }

        if ($preview->hostName) {
            $hostLine = self::wrap(
                sprintf('Hosted by %s', $preview->hostName),
                self::fontPath('Regular'),
                30,
                $maxWidth,
                1,
            )[0];

            imagettftext($canvas, 30, 0, $left, $baseline + 10, $muted, self::fontPath('Regular'), $hostLine);
        }

        $ctaText = self::fitToWidth(
            sprintf('Join with code %s', $preview->code),
            self::fontPath('Bold'),
            34,
            $maxWidth - 80,
        );

        $ctaBox = imagettfbbox(34, 0, self::fontPath('Bold'), $ctaText);
        $ctaWidth = abs($ctaBox[2] - $ctaBox[0]) + 80;
        $ctaTop = 470;
        $ctaHeight = 80;

        self::fillPill($canvas, $left, $ctaTop, $ctaWidth, $ctaHeight, $accent);
        imagettftext($canvas, 34, 0, $left + 40, $ctaTop + 54, $white, self::fontPath('Bold'), $ctaText);
    }

    private static function fillPill(GdImage $canvas, int $left, int $top, int $width, int $height, int $color): void
    {
        $radius = intdiv($height, 2);

        imagefilledrectangle($canvas, $left + $radius, $top, $left + $width - $radius, $top + $height, $color);
        imagefilledellipse($canvas, $left + $radius, $top + $radius, $height, $height, $color);
        imagefilledellipse($canvas, $left + $width - $radius, $top + $radius, $height, $height, $color);
    }

    /** @return list<string> */
    private static function wrap(
        string $text,
        string $fontPath,
        int $fontSize,
        int $maxWidth,
        int $maxLines = self::HEADLINE_MAX_LINES,
    ): array {
        $lines = [];
        $current = '';

        foreach (preg_split('/\s+/', trim($text)) ?: [] as $word) {
            $candidate = trim("$current $word");

            if ($current !== '' && self::textWidth($candidate, $fontPath, $fontSize) > $maxWidth) {
                $lines[] = $current;
                $current = $word;
            } else {
                $current = $candidate;
            }
        }

        $lines[] = $current;

        if (count($lines) > $maxLines) {
            $lines = array_slice($lines, 0, $maxLines);
            $lines[$maxLines - 1] = rtrim($lines[$maxLines - 1], '.!,') . '…';
        }

        return array_map(static fn (string $line): string => self::fitToWidth(
            $line,
            $fontPath,
            $fontSize,
            $maxWidth,
        ), $lines);
    }

    private static function fitToWidth(string $line, string $fontPath, int $fontSize, int $maxWidth): string
    {
        while (mb_strlen($line) > 1 && self::textWidth($line, $fontPath, $fontSize) > $maxWidth) {
            $line = rtrim(mb_substr($line, 0, -2)) . '…';
        }

        return $line;
    }

    private static function textWidth(string $text, string $fontPath, int $fontSize): int
    {
        $box = imagettfbbox($fontSize, 0, $fontPath, $text);

        return abs($box[2] - $box[0]);
    }

    private static function fontPath(string $weight): string
    {
        return resource_path("fonts/jam/Lato-$weight.ttf");
    }
}
