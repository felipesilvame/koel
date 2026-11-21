<?php

namespace App\Values\User\Preferences;

class ArtistAlbumsNewestFirstPreference extends BooleanPreference
{
    public function getDefaultValue(): true
    {
        return true;
    }
}
