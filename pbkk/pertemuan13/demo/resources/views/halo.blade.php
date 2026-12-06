<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Halaman Halo - Laravel</title>
</head>
<body>
    <h1>Halo!</h1>
    <p>Ini adalah halaman halo dari Laravel menggunakan Controller dan HTML biasa tanpa CSS.</p>
    <ul>
        <li>Nama: {{ $nama }}</li>
        <li>NRP: {{ $nrp }}</li>
        <li>Versi Laravel: {{ app()->version() }}</li>
    </ul>
    <p><a href="/">Kembali ke Welcome</a></p>
</body>
</html>
