<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $new_host_id The public id of the participant who becomes the host
 */
class LeaveJamSessionRequest extends Request
{
    /** @inheritdoc */
    public function rules(): array
    {
        return [
            'new_host_id' => [
                Rule::sometimes(),
                Rule::nullable(),
                Rule::string(),
                Rule::exists(User::class, 'public_id'),
            ],
        ];
    }
}
