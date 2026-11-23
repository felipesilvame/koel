<?php

namespace App\Enums;

enum SmartPlaylistModel: string
{
    case ACOUSTICNESS = 'audio_features.acousticness';
    case ALBUM_NAME = 'album.name';
    case ARTIST_NAME = 'artist.name';
    case DANCEABILITY = 'audio_features.danceability';
    case DATE_ADDED = 'created_at';
    case DATE_MODIFIED = 'updated_at';
    case ENERGY = 'audio_features.energy';
    case GENRE = 'genre';
    case LAST_PLAYED = 'interactions.last_played_at';
    case LENGTH = 'length';
    case PLAY_COUNT = 'interactions.play_count';
    case TEMPO = 'audio_features.tempo';
    case TITLE = 'title';
    case USER_ID = 'interactions.user_id';
    case VALENCE = 'audio_features.valence';
    case YEAR = 'year';

    public function toColumnName(): string
    {
        return match ($this) {
            self::ACOUSTICNESS => 'song_audio_features.acousticness',
            self::ALBUM_NAME => 'songs.album_name',
            self::ARTIST_NAME => 'songs.artist_name',
            self::DANCEABILITY => 'song_audio_features.danceability',
            self::DATE_ADDED => 'songs.created_at',
            self::DATE_MODIFIED => 'songs.updated_at',
            self::ENERGY => 'song_audio_features.energy',
            self::GENRE => 'genres.name',
            self::LENGTH => 'songs.length',
            self::PLAY_COUNT => 'COALESCE(interactions.play_count, 0)',
            self::TEMPO => 'song_audio_features.tempo',
            self::TITLE => 'songs.title',
            self::VALENCE => 'song_audio_features.valence',
            self::YEAR => 'songs.year',
            default => $this->value,
        };
    }

    public function isText(): bool
    {
        return in_array($this, [self::ALBUM_NAME, self::ARTIST_NAME, self::GENRE, self::TITLE], true);
    }

    public function isNumeric(): bool
    {
        return $this->isAudioFeature() || in_array($this, [self::LENGTH, self::PLAY_COUNT, self::YEAR], true);
    }

    public function isDate(): bool
    {
        return in_array($this, [self::LAST_PLAYED, self::DATE_ADDED, self::DATE_MODIFIED], true);
    }

    public function isAudioFeature(): bool
    {
        return in_array(
            $this,
            [self::ACOUSTICNESS, self::DANCEABILITY, self::ENERGY, self::TEMPO, self::VALENCE],
            true,
        );
    }

    /**
     * Indicates whether this model would require a raw SQL query to be used in a smart playlist rule.
     * For example, the play count is a virtual column that needs to be queried with raw SQL.
     */
    public function requiresRawQuery(): bool
    {
        return $this === self::PLAY_COUNT;
    }

    public function getManyToManyRelation(): ?string
    {
        return match (true) {
            $this === self::GENRE => 'genres',
            $this->isAudioFeature() => 'audioFeatures',
            default => null,
        };
    }
}
