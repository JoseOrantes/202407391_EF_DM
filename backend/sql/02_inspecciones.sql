CREATE TABLE `inspecta_tipos_inspeccion` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inspecta_tipo_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `inspecta_tipos_inspeccion` (`nombre`) VALUES
  ('Extintores'),
  ('Instalaciones eléctricas'),
  ('Bodegas'),
  ('Maquinaria');

CREATE TABLE `inspecta_secuencias` (
  `userId` int unsigned NOT NULL,
  `ultimoNumero` smallint unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`userId`),
  CONSTRAINT `fk_inspecta_secuencia_user`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id_user`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `inspecta_inspecciones` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `userId` int unsigned NOT NULL,
  `tipoId` int unsigned NOT NULL,
  `numero` smallint unsigned NOT NULL,
  `codigo` varchar(12) NOT NULL,
  `nombreSitio` varchar(60) NOT NULL,
  `fechaInspeccion` date NOT NULL,
  `estado` enum('conforme', 'no_conforme') NOT NULL,
  `severidad` enum('baja', 'media', 'alta', 'critica') DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `requiereSeguimiento` tinyint(1) NOT NULL DEFAULT 0,
  `fechaSeguimiento` date DEFAULT NULL,
  `createdAt` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inspecta_user_numero` (`userId`, `numero`),
  KEY `idx_inspecta_user_estado` (`userId`, `estado`),
  CONSTRAINT `fk_inspecta_inspeccion_user`
    FOREIGN KEY (`userId`) REFERENCES `users` (`id_user`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_inspecta_inspeccion_tipo`
    FOREIGN KEY (`tipoId`) REFERENCES `inspecta_tipos_inspeccion` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `inspecta_fotografias` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `inspeccionId` int unsigned NOT NULL,
  `orden` tinyint unsigned NOT NULL,
  `mimeType` varchar(10) NOT NULL,
  `contenido` longblob NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_inspecta_foto_orden` (`inspeccionId`, `orden`),
  CONSTRAINT `fk_inspecta_foto_inspeccion`
    FOREIGN KEY (`inspeccionId`) REFERENCES `inspecta_inspecciones` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
