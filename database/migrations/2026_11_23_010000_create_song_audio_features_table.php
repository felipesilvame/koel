<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('song_audio_features', static function (Blueprint $table): void {
            $table->string('song_id', 36)->primary();
            $table->float('danceability');
            $table->float('energy');
            $table->float('valence');
            $table->float('tempo');
            $table->float('loudness');
            $table->tinyInteger('key');
            $table->tinyInteger('mode');
            $table->float('acousticness');
            $table->float('instrumentalness');
            $table->float('liveness');
            $table->float('speechiness');
            $table->string('source', 32);
            $table->timestamp('analyzed_at')->nullable();
            $table->timestamps();

            $table->foreign('song_id')->references('id')->on('songs')->cascadeOnDelete()->cascadeOnUpdate();
        });
    }
};
