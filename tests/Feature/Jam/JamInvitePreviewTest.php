<?php

namespace Tests\Feature\Jam;

use App\Jam\Models\JamSession;
use App\Jam\Services\JamStateStore;
use App\Jam\Values\JamPlaybackState;
use App\Jam\Values\JamQueue;
use App\Jam\Values\JamState;
use App\Models\Album;
use App\Models\Song;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class JamInvitePreviewTest extends TestCase
{
    #[Test]
    public function previewCarriesTheJamNameHostCodeAndALargeImageCard(): void
    {
        config(['koel.clean_urls.enabled' => false]);

        $host = User::factory()->createOne(['name' => 'Ana']);
        JamSession::factory()->for($host, 'host')->createOne(['name' => 'Friday Night', 'code' => 'ABC234']);

        $response = $this->get('jam/join/abc234')->assertOk();

        $response
            ->assertSee('<meta property="og:title" content="Join Friday Night Jam! Listen together live', false)
            ->assertSee('Join Ana&#039;s jam live with the current code: ABC234.', false)
            ->assertSee('<meta name="twitter:card" content="summary_large_image">', false)
            ->assertSee('jam/join/ABC234/preview.png?v=', false)
            ->assertSee('url=' . client_url('jam/join/ABC234'), false);

        $this->assertGreaterThanOrEqual(50, mb_strlen($this->extract($response->getContent(), '<title>(.*?)</title>')));
        $this->assertGreaterThanOrEqual(
            120,
            mb_strlen(html_entity_decode($this->extract(
                $response->getContent(),
                '<meta property="og:description" content="(.*?)">',
            ))),
        );
    }

    #[Test]
    public function titleDoesNotRepeatJamWhenTheNameAlreadyEndsWithIt(): void
    {
        config(['koel.clean_urls.enabled' => false]);
        JamSession::factory()->createOne(['name' => "Ana's Jam", 'code' => 'ABC234']);

        $this->get('jam/join/ABC234')->assertSee('content="Join Ana&#039;s Jam! Listen', false);
    }

    #[Test]
    public function descriptionMentionsNoAccountNeededOnlyWhenAnonymousGuestsAreAllowed(): void
    {
        config(['koel.clean_urls.enabled' => false]);
        JamSession::factory()->createOne(['code' => 'ABC234']);
        JamSession::factory()->withoutAnonymousGuests()->createOne(['code' => 'XYZ234']);

        $this->get('jam/join/ABC234')->assertSee('No account needed.');
        $this->get('jam/join/XYZ234')->assertDontSee('No account needed.');
    }

    #[Test]
    public function previewOfAnUnknownOrClosedJamIsGeneric(): void
    {
        config(['koel.clean_urls.enabled' => false]);
        JamSession::factory()->closed()->createOne(['code' => 'ABC234']);

        $this
            ->get('jam/join/ABC234')
            ->assertOk()
            ->assertSee('content="Join a Jam! Listen', false)
            ->assertSee('Join a jam live with the code: ABC234.');
    }

    #[Test]
    public function cleanUrlsServeTheAppItselfWithThePreviewTags(): void
    {
        config(['koel.clean_urls.enabled' => true]);
        JamSession::factory()->createOne(['name' => 'Friday Night', 'code' => 'ABC234']);

        $this
            ->get('jam/join/ABC234')
            ->assertOk()
            ->assertSee('<div id="app"></div>', false)
            ->assertSee('content="Join Friday Night Jam! Listen', false)
            ->assertDontSee('http-equiv="refresh"', false);
    }

    #[Test]
    public function hashUrlsServeARedirectPageWithThePreviewTags(): void
    {
        config(['koel.clean_urls.enabled' => false]);
        JamSession::factory()->createOne(['name' => 'Friday Night', 'code' => 'ABC234']);

        $this
            ->get('jam/join/ABC234')
            ->assertOk()
            ->assertSee('content="Join Friday Night Jam! Listen', false)
            ->assertDontSee('<div id="app"></div>', false);
    }

    #[Test]
    public function malformedCodeHasNoPreview(): void
    {
        config(['koel.clean_urls.enabled' => false]);

        $this->get('jam/join/abc')->assertNotFound();
    }

    #[Test]
    public function imageIsAPngCardEvenWithoutACover(): void
    {
        JamSession::factory()->createOne(['code' => 'ABC234']);

        $response = $this->get('jam/join/ABC234/preview.png')->assertOk()->assertHeader('Content-Type', 'image/png');

        $this->assertSame([1200, 630], array_slice(getimagesizefromstring($response->getContent()), 0, 2));
    }

    #[Test]
    public function imageOfAnUnknownJamIsStillACard(): void
    {
        $response = $this->get('jam/join/ABC234/preview.png')->assertOk();

        $this->assertSame(1200, getimagesizefromstring($response->getContent())[0]);
    }

    #[Test]
    public function imageIsDrawnFromThePlayingSongCover(): void
    {
        Storage::fake('images');
        Storage::disk('images')->putFileAs('', UploadedFile::fake()->image('cover.png', 300, 300), 'cover.png');

        $session = JamSession::factory()->createOne(['code' => 'ABC234']);
        $song = Song::factory()->for(Album::factory()->createOne(['cover' => 'cover.png']))->createOne();

        app(JamStateStore::class)->putState($session, JamState::make(
            playback: JamPlaybackState::make(currentSongId: $song->id),
            queue: JamQueue::make([$song->id]),
        ));

        $withCover = $this->get('jam/join/ABC234/preview.png')->assertOk()->getContent();

        $session->update(['code' => 'XYZ234']);
        app(JamStateStore::class)->putState($session, JamState::make());

        $withoutCover = $this->get('jam/join/XYZ234/preview.png')->getContent();

        $this->assertNotSame(md5($withoutCover), md5($withCover));
        $this->assertSame([1200, 630], array_slice(getimagesizefromstring($withCover), 0, 2));
    }

    private function extract(string $html, string $pattern): string
    {
        preg_match("#$pattern#s", $html, $matches);

        return $matches[1] ?? '';
    }
}
