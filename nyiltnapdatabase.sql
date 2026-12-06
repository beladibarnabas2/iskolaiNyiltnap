-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Gép: 127.0.0.1
-- Létrehozás ideje: 2026. Dec 06. 12:27
-- Kiszolgáló verziója: 10.4.32-MariaDB
-- PHP verzió: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Adatbázis: `csicska`
--

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `lessons`
--

CREATE TABLE `lessons` (
  `id` int(11) NOT NULL,
  `teacher_id` int(11) NOT NULL,
  `subject_id` int(11) NOT NULL,
  `room_id` int(11) NOT NULL,
  `start_at` datetime NOT NULL,
  `end_at` datetime NOT NULL,
  `capacity` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `lessons`
--

INSERT INTO `lessons` (`id`, `teacher_id`, `subject_id`, `room_id`, `start_at`, `end_at`, `capacity`, `created_at`) VALUES
(1, 1, 1, 1, '2027-01-15 09:00:00', '2027-01-15 09:45:00', 20, '2026-12-04 18:38:39'),
(2, 2, 2, 3, '2027-01-15 09:15:00', '2027-01-15 09:45:00', 18, '2026-12-04 18:38:39'),
(3, 3, 3, 2, '2027-01-15 09:00:00', '2027-01-15 09:45:00', 25, '2026-12-04 18:38:39'),
(4, 4, 5, 6, '2027-01-15 10:00:00', '2027-01-15 10:45:00', 30, '2026-12-04 18:38:39'),
(5, 5, 6, 4, '2027-01-15 10:00:00', '2027-01-15 10:45:00', 12, '2026-12-04 18:38:39'),
(6, 6, 7, 5, '2027-01-15 10:00:00', '2027-01-15 10:45:00', 14, '2026-12-04 18:38:39'),
(7, 1, 4, 1, '2027-01-15 11:00:00', '2027-01-15 11:45:00', 20, '2026-12-04 18:38:39'),
(8, 2, 2, 3, '2027-01-15 11:00:00', '2027-01-15 11:45:00', 16, '2026-12-04 18:38:39'),
(9, 3, 5, 2, '2027-01-15 11:00:00', '2027-01-15 11:45:00', 25, '2026-12-04 18:38:39'),
(10, 4, 8, 6, '2027-01-15 12:00:00', '2027-01-15 12:45:00', 30, '2026-12-04 18:38:39'),
(11, 5, 6, 4, '2027-01-15 12:00:00', '2027-01-15 12:45:00', 12, '2026-12-04 18:38:39'),
(12, 6, 1, 5, '2027-01-15 12:00:00', '2027-01-15 12:45:00', 14, '2026-12-04 18:38:39');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `registrations`
--

CREATE TABLE `registrations` (
  `id` int(11) NOT NULL,
  `user_id` int(11) NOT NULL,
  `lesson_id` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `registrations`
--

INSERT INTO `registrations` (`id`, `user_id`, `lesson_id`, `created_at`) VALUES
(1, 2, 1, '2026-12-04 18:38:39'),
(2, 2, 2, '2026-12-04 18:38:39'),
(3, 3, 1, '2026-12-04 18:38:39'),
(4, 3, 4, '2026-12-04 18:38:39'),
(5, 4, 2, '2026-12-04 18:38:39'),
(6, 4, 5, '2026-12-04 18:38:39'),
(7, 5, 3, '2026-12-04 18:38:39'),
(8, 5, 6, '2026-12-04 18:38:39'),
(9, 6, 7, '2026-12-04 18:38:39'),
(10, 6, 8, '2026-12-04 18:38:39'),
(11, 7, 9, '2026-12-04 18:38:39'),
(12, 7, 10, '2026-12-04 18:38:39'),
(13, 8, 11, '2026-12-04 18:38:39'),
(14, 8, 12, '2026-12-04 18:38:39');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `rooms`
--

CREATE TABLE `rooms` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `rooms`
--

INSERT INTO `rooms` (`id`, `name`) VALUES
(1, '101-es terem'),
(2, '102-es terem'),
(6, 'Aula'),
(4, 'Biologia labor'),
(5, 'Fizika labor'),
(3, 'Informatika terem');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `sessions`
--

CREATE TABLE `sessions` (
  `id` int(11) NOT NULL,
  `token_hash` varchar(64) NOT NULL,
  `user_id` int(11) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `sessions`
--

INSERT INTO `sessions` (`id`, `token_hash`, `user_id`, `expires_at`, `created_at`) VALUES
(4, '50019c187d9b38f5912dfaa282adfa1b2ede90e4e8ad2550e560b4c0e1a9bf32', 30, '2026-12-11 20:27:57', '2026-12-04 20:27:57');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `subjects`
--

CREATE TABLE `subjects` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `subjects`
--

INSERT INTO `subjects` (`id`, `name`) VALUES
(5, 'Angol nyelv'),
(6, 'Biologia'),
(7, 'Fizika'),
(2, 'Informatika'),
(8, 'Kem ia'),
(4, 'Magyar nyelv es irodalom'),
(1, 'Matematika'),
(3, 'Tortenelem');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `teachers`
--

CREATE TABLE `teachers` (
  `id` int(11) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `teachers`
--

INSERT INTO `teachers` (`id`, `name`) VALUES
(1, 'Kovacs Andrea'),
(2, 'Nagy Peter'),
(3, 'Szabo Eszter'),
(4, 'Toth Gabor'),
(5, 'Horvath Katalin'),
(6, 'Varga Daniel');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `password_hash` varchar(255) DEFAULT NULL,
  `role` enum('visitor','admin') NOT NULL DEFAULT 'visitor',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `created_at`) VALUES
(1, 'Rendszergazda', 'admin@nyiltnap.hu', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'admin', '2026-12-04 18:38:39'),
(2, 'Kiss Anna', 'anna.kiss@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(3, 'Nagy Bence', 'bence.nagy@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(4, 'Toth Lilla', 'lilla.toth@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(5, 'Farkas Mark', 'mark.farkas@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(6, 'Balogh Emma', 'emma.balogh@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(7, 'Molnar David', 'david.molnar@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(8, 'Papp Zsofia', 'zsofia.papp@example.com', 'scrypt$nyiltnap_demo_salt_2026$33f15f40a2211d1d1dfd45f99bd839c7527d59de76c0e595e094711af9ed3f74759b4724d136c56f8b90cbad2a9147b4baf2f596e815c82e8ef0a3aa21fdf348', 'visitor', '2026-12-04 18:38:39'),
(28, 'proba', 'proba@gmail.com', 'scrypt$f88e81eae5b647f2f3bfafe1e862de8d$bfe9a206bd4e6bcc188486512fac0f6da403646f1d7c39ea52f16fc18f5aa71556529334222effc9d6d48309a7ed007178ebbb66c571d2c6947da47fccab2c57', 'visitor', '2026-12-04 18:45:37'),
(30, 'admin', 'admin@gmail.com', 'scrypt$12e3b9be3b87ef0a59b5ea07f5b9a0b7$a7fcf290180406bb1c49b87c53aab999b0d030a036b9d35a673a5e059707c11be8aa736c94472ebc409de05fac118aac15f6a16ff3049300d2a1e9188c6bf98a', 'admin', '2026-12-04 20:26:59');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `__drizzle_migrations`
--

CREATE TABLE `__drizzle_migrations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `hash` text NOT NULL,
  `created_at` bigint(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `__drizzle_migrations`
--

INSERT INTO `__drizzle_migrations` (`id`, `hash`, `created_at`) VALUES
(1, '4c28627e81fc7a5e8f77c050250be8852a74236d3c6e67e89544f194e5e6cded', 1793820055259),
(2, '1ee21af0a2574005c07a0ed05d316b09eecb7873769b83a07ee84c16e0d98a0a', 1794863622476);

--
-- Indexek a kiírt táblákhoz
--

--
-- A tábla indexei `lessons`
--
ALTER TABLE `lessons`
  ADD PRIMARY KEY (`id`),
  ADD KEY `lessons_teacher_id_teachers_id_fk` (`teacher_id`),
  ADD KEY `lessons_subject_id_subjects_id_fk` (`subject_id`),
  ADD KEY `lessons_room_id_rooms_id_fk` (`room_id`);

--
-- A tábla indexei `registrations`
--
ALTER TABLE `registrations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `registrations_user_lesson_unique` (`user_id`,`lesson_id`),
  ADD KEY `registrations_lesson_id_lessons_id_fk` (`lesson_id`);

--
-- A tábla indexei `rooms`
--
ALTER TABLE `rooms`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `rooms_name_unique` (`name`);

--
-- A tábla indexei `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `sessions_token_hash_unique` (`token_hash`),
  ADD KEY `sessions_user_id_users_id_fk` (`user_id`);

--
-- A tábla indexei `subjects`
--
ALTER TABLE `subjects`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `subjects_name_unique` (`name`);

--
-- A tábla indexei `teachers`
--
ALTER TABLE `teachers`
  ADD PRIMARY KEY (`id`);

--
-- A tábla indexei `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`);

--
-- A tábla indexei `__drizzle_migrations`
--
ALTER TABLE `__drizzle_migrations`
  ADD PRIMARY KEY (`id`);

--
-- A kiírt táblák AUTO_INCREMENT értéke
--

--
-- AUTO_INCREMENT a táblához `lessons`
--
ALTER TABLE `lessons`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT a táblához `registrations`
--
ALTER TABLE `registrations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=31;

--
-- AUTO_INCREMENT a táblához `rooms`
--
ALTER TABLE `rooms`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT a táblához `sessions`
--
ALTER TABLE `sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT a táblához `subjects`
--
ALTER TABLE `subjects`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT a táblához `teachers`
--
ALTER TABLE `teachers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT a táblához `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=31;

--
-- AUTO_INCREMENT a táblához `__drizzle_migrations`
--
ALTER TABLE `__drizzle_migrations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Megkötések a kiírt táblákhoz
--

--
-- Megkötések a táblához `lessons`
--
ALTER TABLE `lessons`
  ADD CONSTRAINT `lessons_room_id_rooms_id_fk` FOREIGN KEY (`room_id`) REFERENCES `rooms` (`id`),
  ADD CONSTRAINT `lessons_subject_id_subjects_id_fk` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`),
  ADD CONSTRAINT `lessons_teacher_id_teachers_id_fk` FOREIGN KEY (`teacher_id`) REFERENCES `teachers` (`id`);

--
-- Megkötések a táblához `registrations`
--
ALTER TABLE `registrations`
  ADD CONSTRAINT `registrations_lesson_id_lessons_id_fk` FOREIGN KEY (`lesson_id`) REFERENCES `lessons` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `registrations_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Megkötések a táblához `sessions`
--
ALTER TABLE `sessions`
  ADD CONSTRAINT `sessions_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
