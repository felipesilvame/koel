<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <meta http-equiv="refresh" content="0; url={{ $preview->joinUrl }}">

    <title>{{ $preview->title }}</title>
    @include('jam.preview-meta')

    <link rel="icon" href="{{ koel_branding('logo') ?? static_url('img/icon.png') }}">
</head>
<body>
<p><a href="{{ $preview->joinUrl }}">{{ $preview->title }}</a></p>
</body>
</html>
