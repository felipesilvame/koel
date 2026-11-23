<?php

namespace Database\Factories;

use App\Helpers\Uuid;
use App\Jam\Models\StaticJam;
use App\Jam\Values\StaticJamSettings;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<StaticJam>
 */
class StaticJamFactory extends Factory
{
    protected $model = StaticJam::class;

    /** @inheritdoc */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'code' => Str::lower(Str::random(10)),
            'name' => fake()->words(3, true),
            'description' => fake()->sentence(),
            'is_active' => true,
            'settings' => StaticJamSettings::make(),
        ];
    }

    public function inactive(): self
    {
        return $this->state(['is_active' => false]);
    }

    /**
     * Open the room too, as a static Jam created through the app always has one.
     */
    public function configure(): self
    {
        return $this->afterCreating(static function (StaticJam $staticJam): void {
            $staticJam
                ->session()
                ->create([
                    ...$staticJam->toSessionAttributes(),
                    'uuid' => Uuid::generate(),
                    'host_id' => $staticJam->user_id,
                ]);
        });
    }
}
