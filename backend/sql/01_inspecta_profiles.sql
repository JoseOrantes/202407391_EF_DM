CREATE TABLE `inspecta_profiles` (
  `userId` int unsigned NOT NULL,
  `nombreCompleto` varchar(200) NOT NULL,
  `telefono` varchar(50) NOT NULL,
  `cargo` varchar(100) NOT NULL,
  `zonaAsignada` varchar(100) NOT NULL,
  PRIMARY KEY (`userId`),
  CONSTRAINT `fk_inspecta_profiles_user`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id_user`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;


