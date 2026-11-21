<?php

namespace Database\Factories;

use App\Helpers\Uuid;
use App\Jam\Models\AnonymousGuest;
use App\Jam\Models\JamSession;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<AnonymousGuest>
 */
class AnonymousGuestFactory extends Factory
{
    protected $model = AnonymousGuest::class;

    /** @inheritdoc */
    public function definition(): array
    {
        return [
            'public_id' => Uuid::generate(),
            'jam_session_id' => JamSession::factory(),
            'name' => fake()->firstName(),
        ];
    }
}
