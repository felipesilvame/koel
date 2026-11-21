<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Helpers\Uuid;
use App\Http\Requests\API\Request;
use Illuminate\Validation\Rule;

/**
 * Anonymous guests may only ask for a Jam's presence channel. Koel's other channels expect a user and
 * would fail on a guest.
 *
 * @property-read string $channel_name
 * @property-read string $socket_id
 */
class AuthorizeJamChannelRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'channel_name' => [
                Rule::required(),
                Rule::string(),
                Rule::regex(sprintf('/^presence-jam\.%s$/', Uuid::REGEX)),
            ],
            'socket_id' => [Rule::required(), Rule::string()],
        ];
    }
}
