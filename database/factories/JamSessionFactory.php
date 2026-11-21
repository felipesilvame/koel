<?php

namespace Database\Factories;

use App\Helpers\Uuid;
use App\Jam\Models\JamSession;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<JamSession>
 */
class JamSessionFactory extends Factory
{
    protected $model = JamSession::class;

    /** @inheritdoc */
    public function definition(): array
    {
        return [
            'uuid' => Uuid::generate(),
            'code' => Str::upper(Str::random(6)),
            'host_id' => User::factory(),
            'name' => fake()->words(3, true),
            'is_active' => true,
            'allow_guest_queue' => true,
            'allow_guest_control' => false,
            'allow_anonymous_guests' => true,
        ];
    }

    public function closed(): self
    {
        return $this->state(['is_active' => false]);
    }

    public function withoutAnonymousGuests(): self
    {
        return $this->state(['allow_anonymous_guests' => false]);
    }

    /**
     * Make the host a participant too, as a session created through the app always has it.
     */
    public function configure(): self
    {
        return $this->afterCreating(static function (JamSession $session): void {
            $session->participants()->syncWithoutDetaching([$session->host_id]);
        });
    }
}
