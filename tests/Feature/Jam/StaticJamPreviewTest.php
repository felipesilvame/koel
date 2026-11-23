<?php

namespace Tests\Feature\Jam;

use App\Jam\Models\StaticJam;
use App\Models\User;
use App\Services\Image\ImageStorage;
use GdImage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class StaticJamPreviewTest extends TestCase
{
    public function setUp(): void
    {
        parent::setUp();

        Storage::fake(ImageStorage::DISK);
        config(['koel.clean_urls.enabled' => false]);
    }

    #[Test]
    public function previewCarriesTheRoomsOwnNameAndDescription(): void
    {
        StaticJam::factory()->createOne([
            'code' => 'synthwave-fm',
            'name' => 'Midnight Synthwave Radio',
            'description' => 'Join anytime.',
        ]);

        $this
            ->get('jam/s/Synthwave-FM')
            ->assertOk()
            ->assertSee('<meta property="og:title" content="Midnight Synthwave Radio">', false)
            ->assertSee('<meta property="og:description" content="Join anytime.">', false)
            ->assertSee(sprintf('<meta property="og:url" content="%s">', route('jam.static', 'synthwave-fm')), false)
            ->assertSee('jam/s/synthwave-fm/preview.png?v=', false)
            ->assertSee('url=' . client_url('jam/s/synthwave-fm'), false);
    }

    #[Test]
    public function previewWithoutADescriptionInvitesToJoin(): void
    {
        $owner = User::factory()->createOne(['name' => 'Ana']);
        StaticJam::factory()->for($owner, 'owner')->createOne(['code' => 'lobby', 'description' => null]);

        $this->get('jam/s/lobby')->assertSee('Join Ana&#039;s jam live with the current code: lobby.', false);
    }

    #[Test]
    public function cleanUrlsServeTheAppItselfWithThePreviewTags(): void
    {
        config(['koel.clean_urls.enabled' => true]);
        StaticJam::factory()->createOne(['code' => 'lobby', 'name' => 'The Lobby']);

        $this
            ->get('jam/s/lobby')
            ->assertOk()
            ->assertSee('<div id="app"></div>', false)
            ->assertSee('<meta property="og:title" content="The Lobby">', false);
    }

    #[Test]
    public function previewOfADeactivatedRoomGivesNothingAway(): void
    {
        StaticJam::factory()->inactive()->createOne(['code' => 'lobby', 'name' => 'The Lobby']);

        $this
            ->get('jam/s/lobby')
            ->assertOk()
            ->assertDontSee('The Lobby')
            ->assertSee('content="Join a Jam! Listen', false)
            ->assertSee('url=' . client_url('jam/s/lobby'), false);
    }

    #[Test]
    public function imageIsTheRoomsOwnInPlaceOfADrawnCard(): void
    {
        $this->putSolidImage('banner.png', red: 255);
        StaticJam::factory()->createOne(['code' => 'lobby', 'og_image' => 'banner.png']);

        $image = $this->getPreviewImage();

        self::assertSame([1200, 630], [imagesx($image), imagesy($image)]);
        self::assertSame(['red' => 255, 'green' => 0, 'blue' => 0, 'alpha' => 0], self::colorAt($image, 600, 315));
    }

    #[Test]
    public function imageFallsBackToACardWithTheLogo(): void
    {
        $this->putSolidImage('logo.png', green: 255);
        StaticJam::factory()->createOne(['code' => 'lobby', 'logo' => 'logo.png']);

        $middleOfTheLogo = self::colorAt($this->getPreviewImage(), 290, 315);

        self::assertSame(['red' => 0, 'green' => 255, 'blue' => 0, 'alpha' => 0], $middleOfTheLogo);
    }

    #[Test]
    public function imageFitsTheLongestCode(): void
    {
        StaticJam::factory()->createOne(['code' => str_repeat('a', 64)]);

        $image = imagecreatefromstring(
            $this
                ->get('jam/s/' . str_repeat('a', 64) . '/preview.png')
                ->assertOk()
                ->getContent(),
        );

        self::assertSame(['red' => 24, 'green' => 24, 'blue' => 27, 'alpha' => 0], self::colorAt($image, 1190, 510));
    }

    private function putSolidImage(string $fileName, int $red = 0, int $green = 0): void
    {
        $image = imagecreatetruecolor(600, 600);
        imagefill($image, 0, 0, imagecolorallocate($image, $red, $green, 0));

        ob_start();
        imagepng($image);

        Storage::disk(ImageStorage::DISK)->putFileAs(
            '',
            UploadedFile::fake()->createWithContent($fileName, (string) ob_get_clean()),
            $fileName,
        );
    }

    private function getPreviewImage(): GdImage
    {
        return imagecreatefromstring($this->get('jam/s/lobby/preview.png')->assertOk()->getContent());
    }

    /** @return array{red: int, green: int, blue: int, alpha: int} */
    private static function colorAt(GdImage $image, int $x, int $y): array
    {
        return imagecolorsforindex($image, imagecolorat($image, $x, $y));
    }
}
