<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Jam\Enums\JamPlaybackAction;
use App\Jam\Values\JamPlaybackCommand;
use App\Rules\AllPlayablesAreAccessibleBy;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $song_id
 */
class JamPlaybackRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        $action = $this->enum('action', JamPlaybackAction::class);

        return [
            'action' => [Rule::required(), Rule::enum(JamPlaybackAction::class)],
            'song_id' => [
                Rule::requiredIf(in_array($action, [JamPlaybackAction::PLAY, JamPlaybackAction::ENDED], true)),
                Rule::string(),
                new AllPlayablesAreAccessibleBy($this->user()),
            ],
            'position_ms' => [
                Rule::requiredIf($action === JamPlaybackAction::SEEK),
                Rule::nullable(),
                Rule::numeric()->integer()->min(0),
            ],
        ];
    }

    public function toCommand(): JamPlaybackCommand
    {
        return JamPlaybackCommand::make(
            action: $this->enum('action', JamPlaybackAction::class),
            songId: $this->song_id,
            positionMs: $this->filled('position_ms') ? $this->integer('position_ms') : null,
        );
    }
}
