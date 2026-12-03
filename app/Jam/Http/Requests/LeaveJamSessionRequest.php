<?php

declare(strict_types=1);

namespace App\Jam\Http\Requests;

use App\Http\Requests\API\Request;
use App\Models\User;
use Illuminate\Validation\Rule;

/**
 * @property-read ?string $new_host_id The public id of the participant who becomes the host
 * @property-read ?string $device The device leaving, for an account in the Jam on several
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
            'device' => [Rule::sometimes(), Rule::string(), Rule::uuid()],
        ];
    }
}
