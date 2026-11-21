<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Rules\AllPlayablesAreAccessibleBy;
use Illuminate\Validation\Rule;

/**
 * @property-read array<string> $song_ids
 * @property-read ?string $play_song_id
 */
class JamQueueUpdateRequest extends Request
{
    public const int MAX_QUEUE_LENGTH = 1000;

    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'song_ids' => [
                Rule::present(),
                Rule::list(),
                'max:' . self::MAX_QUEUE_LENGTH,
                new AllPlayablesAreAccessibleBy($this->user()),
            ],
            'song_ids.*' => [Rule::string()],
            'play_song_id' => [
                Rule::sometimes(),
                Rule::nullable(),
                Rule::string(),
                Rule::in($this->input('song_ids', [])),
            ],
        ];
    }
}
