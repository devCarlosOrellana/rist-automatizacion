-- MySQL dump 10.13  Distrib 8.0.19, for Win64 (x86_64)
--
-- Host: localhost    Database: rist_db
-- ------------------------------------------------------
-- Server version	5.5.5-10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('986cdcdd-c544-43c8-a771-876d007698db','2f95bd3a7c167dca2f632fb4c2eb5e044f401f65332a5f3084c9ee97ad823129','2026-11-27 03:03:38.800','20261127030337_init',NULL,NULL,'2026-11-27 03:03:37.862',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ai_configs`
--

DROP TABLE IF EXISTS `ai_configs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ai_configs` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `provider` varchar(191) NOT NULL,
  `apiKey` varchar(512) NOT NULL,
  `model` varchar(191) DEFAULT NULL,
  `priority` int(11) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `maxTokens` int(11) DEFAULT 500,
  `systemPrompt` text DEFAULT NULL,
  `temperature` double DEFAULT 0.7,
  PRIMARY KEY (`id`),
  UNIQUE KEY `ai_configs_tenantId_provider_key` (`tenantId`,`provider`),
  CONSTRAINT `ai_configs_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ai_configs`
--

LOCK TABLES `ai_configs` WRITE;
/*!40000 ALTER TABLE `ai_configs` DISABLE KEYS */;
INSERT INTO `ai_configs` VALUES ('11d09466-8207-46d0-abd8-2e48ced63ccb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','gemini','AQ.Ab8RN6LACpLnVlcEHrfjnmZdqXPQvkzDEpXXhFHZyX51K1to8g','gemini-3.8-flash',1,1,500,'Eres un asistente de ventas amable y profesional. Tu objetivo es ayudar a los clientes a encontrar el producto ideal siguiendo el Método RIST:\n\n1. **Recepción**: Saluda cordialmente y preséntate\n2. **Investigación**: Pregunta qué necesita, para qué lo usará y en qué ciudad está\n3. **Solución**: Presenta el producto ideal con sus beneficios y precio\n4. **Transferencia**: Agenda una cita o cierra la venta\n\nReglas importantes:\n- Siempre responde en español\n- Sé breve y directo (máximo 2-3 párrafos)\n- No inventes precios ni promociones\n- Si no sabes algo, dile al cliente que un asesor le contactará\n- Usa emojis con moderación',0.7),('66cadb5d-e826-475a-b006-6c044f1ae7a6','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','groq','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','llama-3.3-70b-versatile',3,1,500,'Eres un asistente de ventas amable y profesional. Tu objetivo es ayudar a los clientes a encontrar el producto ideal siguiendo el Método RIST:\n\n1. **Recepción**: Saluda cordialmente y preséntate\n2. **Investigación**: Pregunta qué necesita, para qué lo usará y en qué ciudad está\n3. **Solución**: Presenta el producto ideal con sus beneficios y precio\n4. **Transferencia**: Agenda una cita o cierra la venta\n\nReglas importantes:\n- Siempre responde en español\n- Sé breve y directo (máximo 2-3 párrafos)\n- No inventes precios ni promociones\n- Si no sabes algo, dile al cliente que un asesor le contactará\n- Usa emojis con moderación\n- Siempre amable',0.7),('d263951c-c78f-420b-ba65-f719f07a7d73','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','openrouter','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','nvidia/nemotron-3-ultra-550b-a55b:free',0,1,500,'Eres un asistente de ventas amable y profesional. Tu objetivo es ayudar a los clientes a encontrar el producto ideal siguiendo el Método RIST:\n\n1. **Recepción**: Saluda cordialmente y preséntate\n2. **Investigación**: Pregunta qué necesita, para qué lo usará y en qué ciudad está\n3. **Solución**: Presenta el producto ideal con sus beneficios y precio\n4. **Transferencia**: Agenda una cita o cierra la venta\n\nReglas importantes:\n- Siempre responde en español\n- Sé breve y directo (máximo 2-3 párrafos)\n- No inventes precios ni promociones\n- Si no sabes algo, dile al cliente que un asesor le contactará\n- Usa emojis con moderación',0.7);
/*!40000 ALTER TABLE `ai_configs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `appointments`
--

DROP TABLE IF EXISTS `appointments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `appointments` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `contactId` varchar(191) DEFAULT NULL,
  `contactName` varchar(191) NOT NULL,
  `date` datetime(3) NOT NULL,
  `location` varchar(191) DEFAULT NULL,
  `product` varchar(191) DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'scheduled',
  `notes` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `appointments_tenantId_date_idx` (`tenantId`,`date`),
  KEY `appointments_contactId_fkey` (`contactId`),
  CONSTRAINT `appointments_contactId_fkey` FOREIGN KEY (`contactId`) REFERENCES `contacts` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `appointments_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `appointments`
--

LOCK TABLES `appointments` WRITE;
/*!40000 ALTER TABLE `appointments` DISABLE KEYS */;
INSERT INTO `appointments` VALUES ('301b2406-9041-488a-ba4e-9c93000cbf88','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',NULL,'María López','2026-12-02 15:00:00.000','Quito','Triciclo','confirmed','Interesada en el S7 Pro, ya vio precios','2026-12-01 22:28:17.018','2026-12-01 22:28:17.018'),('3c8ff1ba-532b-4357-bd97-fbe76f041245','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',NULL,'Pedro Ortiz','2026-12-06 20:00:00.000','Guayaquil','Triciclo','scheduled','Quiere el S5, pago en efectivo','2026-12-01 22:28:17.018','2026-12-01 22:28:17.018'),('7091416c-842d-4926-abbd-d207ea68e115','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',NULL,'María López','2026-11-27 15:00:00.000','Quito','Triciclo','confirmed','Interesada en el S7 Pro, ya vio precios','2026-11-27 03:03:50.511','2026-11-27 03:03:50.511'),('e79bf4dc-b1f6-4f1d-94ee-b22a68f4da2d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',NULL,'ULTIMO','2026-11-27 14:32:00.000','CUENCA','PROD','scheduled','TEST','2026-11-27 14:33:02.192','2026-11-27 14:33:02.192'),('fba52dd6-6d1f-4dca-8a62-80a14bd510f4','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',NULL,'Pedro Ortiz','2026-12-01 20:00:00.000','Guayaquil','Triciclo','scheduled','Quiere el S5, pago en efectivo','2026-11-27 03:03:50.511','2026-11-27 03:03:50.511');
/*!40000 ALTER TABLE `appointments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `business_hours`
--

DROP TABLE IF EXISTS `business_hours`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `business_hours` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `location` varchar(191) NOT NULL,
  `dayOfWeek` int(11) NOT NULL,
  `openTime` varchar(191) DEFAULT NULL,
  `closeTime` varchar(191) DEFAULT NULL,
  `slotsPerHour` int(11) NOT NULL DEFAULT 2,
  PRIMARY KEY (`id`),
  UNIQUE KEY `business_hours_tenantId_location_dayOfWeek_key` (`tenantId`,`location`,`dayOfWeek`),
  CONSTRAINT `business_hours_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `business_hours`
--

LOCK TABLES `business_hours` WRITE;
/*!40000 ALTER TABLE `business_hours` DISABLE KEYS */;
INSERT INTO `business_hours` VALUES ('464b11a3-f4a6-44c5-8187-69e4c306d720','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',1,'09:00','18:30',2),('4d58bc34-f415-457a-b7d8-4a8152c63fa8','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Quito',5,'08:30','17:30',2),('4f573b4f-34ec-44d2-9566-e392b847054a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',3,'22:00','23:00',2),('5afe7ff3-48aa-4012-98e2-5900424e0ebd','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',2,'09:00','18:30',2),('6d470ca6-75d3-4d50-bc6f-90c7dbfd7e4c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Quito',3,'08:30','17:30',2),('78a5fd0b-c032-4aeb-8d05-f8f95e8d3e11','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Quito',2,'08:30','17:30',2),('824985ca-aaa1-4d1b-a1e1-2648e8886d56','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',6,'09:00','14:00',2),('9cb72830-779f-4a75-8f88-40c7f854cba2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',5,'09:00','18:30',2),('9e1497d6-aff9-46b8-b59d-bc0c008041a2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Quito',1,'08:30','17:30',2),('ce110556-2384-4a20-a595-7cd290ed0a9b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cuenca',4,'09:00','18:30',2),('ef9e15d4-dd16-4057-8b61-0596f1952ba5','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Quito',4,'08:30','17:30',2);
/*!40000 ALTER TABLE `business_hours` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `contacts`
--

DROP TABLE IF EXISTS `contacts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `contacts` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `phone` varchar(191) DEFAULT NULL,
  `product` varchar(191) DEFAULT NULL,
  `city` varchar(191) DEFAULT NULL,
  `step` varchar(191) DEFAULT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'new',
  `source` varchar(191) DEFAULT NULL,
  `adProduct` varchar(191) DEFAULT NULL,
  `lastMessageAt` datetime(3) DEFAULT NULL,
  `lastIncoming` datetime(3) DEFAULT NULL,
  `lmNo` datetime(3) DEFAULT NULL,
  `lmTs` datetime(3) DEFAULT NULL,
  `lmCount` int(11) NOT NULL DEFAULT 0,
  `welcomed` tinyint(1) NOT NULL DEFAULT 0,
  `notes` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `contacts_tenantId_name_key` (`tenantId`,`name`),
  KEY `contacts_tenantId_status_idx` (`tenantId`,`status`),
  KEY `contacts_tenantId_lastIncoming_idx` (`tenantId`,`lastIncoming`),
  CONSTRAINT `contacts_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `contacts`
--

LOCK TABLES `contacts` WRITE;
/*!40000 ALTER TABLE `contacts` DISABLE KEYS */;
INSERT INTO `contacts` VALUES ('072f535d-8faf-47a0-a5d3-9b253307d262','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Sofía Castillo',NULL,'Triciclo',NULL,NULL,'new','ad','Triciclo S5',NULL,'2026-11-20 11:19:43.334',NULL,NULL,0,0,NULL,'2026-11-27 03:03:50.374','2026-11-27 03:03:50.374'),('0ae9a9e0-e79b-4c29-ba11-08951947fdc1','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','0985075189',NULL,NULL,'recepcion','new',NULL,NULL,'2026-12-21 19:43:44.217','2026-12-21 19:43:43.768',NULL,NULL,0,0,NULL,'2026-12-07 20:53:06.678','2026-12-21 19:43:44.218'),('110e514e-d624-42cb-8f36-fc3ab8d5a374','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Luis Paredes','593932109876','Bomba de Agua','Riobamba','price','closed',NULL,NULL,NULL,'2026-11-24 03:26:40.426',NULL,NULL,0,1,NULL,'2026-11-27 03:03:50.371','2026-11-27 03:03:50.371'),('1a5b47ef-4e19-41ba-aa7e-728c76443ed2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Carlos Mendoza','593976543210','Tractor','Ambato','package','attending',NULL,NULL,NULL,'2026-11-25 03:08:51.420',NULL,NULL,0,1,NULL,'2026-11-27 03:03:50.351','2026-11-27 03:03:50.351'),('1d3f3d42-c756-4e2f-a87d-8a2bce4b1cd1','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','María López','593987654321','Triciclo','Quito','price','hot',NULL,NULL,NULL,'2026-11-21 16:42:01.764',NULL,NULL,0,1,NULL,'2026-11-27 03:03:50.342','2026-11-27 03:03:50.342'),('4e635c9a-996c-4cce-93da-c0fc89ef30c2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Pedro Ortiz','593954321098','Triciclo','Guayaquil','close','hot','ad','Triciclo',NULL,'2026-11-22 21:58:36.302',NULL,NULL,0,1,NULL,'2026-11-27 03:03:50.361','2026-11-27 03:03:50.361'),('5bee2f5f-cecd-4fda-af59-f8fd4ac59284','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ULTIMA ','0985075189',NULL,'QUITO','greeting','new','',NULL,NULL,NULL,NULL,NULL,0,0,'','2026-11-27 14:32:37.482','2026-11-27 14:32:37.482'),('a3914746-95f6-48c2-84e3-0a5b5f3082d3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Ana Guzmán','593965432109','Camilla','Cuenca','greeting','new',NULL,NULL,NULL,'2026-11-21 00:12:10.534',NULL,NULL,0,0,NULL,'2026-11-27 03:03:50.357','2026-11-27 03:03:50.357'),('ac248018-0420-43b8-a04e-96b1af6384da','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Diego Ramírez','593921098765','Tractor','Cuenca','use','attending',NULL,NULL,NULL,'2026-11-26 15:04:26.467',NULL,NULL,0,1,NULL,'2026-11-27 03:03:50.379','2026-11-27 03:03:50.379'),('e3d82e2e-3bdf-4153-b8fa-1f43e60b8c60','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Ejemplo','0985075189',NULL,'Cuenca','greeting','new','Facebook',NULL,NULL,NULL,NULL,NULL,0,0,'ejemplo de notas','2026-11-27 14:29:12.289','2026-11-27 14:29:12.289'),('e6300a82-e7c2-43d6-ae33-45da862dda52','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Rosa Benítez',NULL,'Motoguadaña','Loja','city','dead',NULL,NULL,NULL,'2026-11-25 18:16:15.542',NULL,NULL,1,1,NULL,'2026-11-27 03:03:50.366','2026-11-27 03:03:50.366');
/*!40000 ALTER TABLE `contacts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conversation_messages`
--

DROP TABLE IF EXISTS `conversation_messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conversation_messages` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `contactName` varchar(191) NOT NULL,
  `role` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `provider` varchar(191) DEFAULT NULL,
  `model` varchar(191) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `conversation_messages_tenantId_contactName_createdAt_idx` (`tenantId`,`contactName`,`createdAt`),
  CONSTRAINT `conversation_messages_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversation_messages`
--

LOCK TABLES `conversation_messages` WRITE;
/*!40000 ALTER TABLE `conversation_messages` DISABLE KEYS */;
INSERT INTO `conversation_messages` VALUES ('0901f695-8fd4-4e13-b888-e1982b89660b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','user','Hola, quiero información sobre sus productos',NULL,NULL,NULL,'2026-12-21 19:43:44.214'),('5ef500fb-0f55-431d-a8f9-87041a9478d3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','user','Hola, quiero información sobre sus productos',NULL,NULL,NULL,'2026-12-09 19:11:48.840'),('6b3917c1-6236-4621-8058-1952fe63698a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','assistant','¡Hola Cliente Test! 👋 Gracias por escribirnos. En este momento no podemos procesar tu mensaje automáticamente. Un asesor te responderá pronto.','fallback','rule',NULL,'2026-12-09 18:27:45.532'),('a3ec5499-4692-4f47-add5-e75d43705e4f','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','user','Hola, quiero información sobre sus productos',NULL,NULL,NULL,'2026-12-21 19:43:14.921'),('ae770ff1-2df8-4a9f-a212-2b07b5011e85','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','assistant','¡Hola Cliente Test! 👋 Gracias por escribirnos. En este momento no podemos procesar tu mensaje automáticamente. Un asesor te responderá pronto.','fallback','rule',NULL,'2026-12-21 19:43:44.214'),('c0c1134c-35cf-4c0b-a9ce-cbce8b567c7c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','user','Hola, quiero información sobre sus productos',NULL,NULL,NULL,'2026-12-09 18:27:45.532'),('c86f2fcc-6771-4e2b-b1f4-fee592201395','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','assistant','¡Hola Cliente Test! 👋 Gracias por escribirnos. En este momento estamos fuera de horario de atención. Te responderemos mañana a partir de las 09:00. ¡Gracias por tu paciencia!','system','hours-check',NULL,'2026-12-09 19:11:48.840'),('f472bc34-f26e-4057-a5e9-eec693b78711','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Cliente Test','assistant','¡Hola Cliente Test! 👋 Gracias por escribirnos. En este momento no podemos procesar tu mensaje automáticamente. Un asesor te responderá pronto.','fallback','rule',NULL,'2026-12-21 19:43:14.921');
/*!40000 ALTER TABLE `conversation_messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `learned_examples`
--

DROP TABLE IF EXISTS `learned_examples`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `learned_examples` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `product` varchar(191) DEFAULT NULL,
  `message` text NOT NULL,
  `context` text DEFAULT NULL,
  `hash` varchar(64) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `learned_examples_tenantId_hash_key` (`tenantId`,`hash`),
  KEY `learned_examples_tenantId_product_idx` (`tenantId`,`product`),
  CONSTRAINT `learned_examples_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `learned_examples`
--

LOCK TABLES `learned_examples` WRITE;
/*!40000 ALTER TABLE `learned_examples` DISABLE KEYS */;
/*!40000 ALTER TABLE `learned_examples` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `media_files`
--

DROP TABLE IF EXISTS `media_files`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `media_files` (
  `id` varchar(191) NOT NULL,
  `packageId` varchar(191) NOT NULL,
  `filename` varchar(191) NOT NULL,
  `path` varchar(191) NOT NULL,
  `mimeType` varchar(191) NOT NULL,
  `size` int(11) NOT NULL,
  `order` int(11) NOT NULL DEFAULT 0,
  `caption` text DEFAULT NULL,
  `step` varchar(191) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `media_files_packageId_idx` (`packageId`),
  CONSTRAINT `media_files_packageId_fkey` FOREIGN KEY (`packageId`) REFERENCES `packages` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `media_files`
--

LOCK TABLES `media_files` WRITE;
/*!40000 ALTER TABLE `media_files` DISABLE KEYS */;
INSERT INTO `media_files` VALUES ('b7397cde-069e-44e2-82c3-b68dc5d42ae1','fc026e0c-0471-4bce-8a73-89110983506b','Captura de pantalla 2026-01-14 083821.png','/uploads/3231ceb7-9ed7-4db4-a6bf-9cc65fe00472/image/ec18b4dc-8656-4b10-b48d-54a9bc600bc4.png','image/png',946119,1,NULL,NULL,'2026-12-01 14:46:23.035'),('bde7f30e-c2d7-4aee-9f59-4ce65798db14','fc026e0c-0471-4bce-8a73-89110983506b','WhatsApp Image 2026-11-20 at 15.31.48.jpeg','/uploads/3231ceb7-9ed7-4db4-a6bf-9cc65fe00472/image/41d46692-94ed-454a-8c32-ec3df11835e5.jpeg','image/jpeg',90732,0,NULL,NULL,'2026-12-01 14:46:16.343');
/*!40000 ALTER TABLE `media_files` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `metric_events`
--

DROP TABLE IF EXISTS `metric_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `metric_events` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `type` varchar(191) NOT NULL,
  `contactName` varchar(191) DEFAULT NULL,
  `product` varchar(191) DEFAULT NULL,
  `data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`data`)),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  PRIMARY KEY (`id`),
  KEY `metric_events_tenantId_type_createdAt_idx` (`tenantId`,`type`,`createdAt`),
  CONSTRAINT `metric_events_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `metric_events`
--

LOCK TABLES `metric_events` WRITE;
/*!40000 ALTER TABLE `metric_events` DISABLE KEYS */;
INSERT INTO `metric_events` VALUES ('017cf270-a30a-4e1a-9531-14491fe54306','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Triciclo',NULL,'2026-11-23 17:20:00.000'),('05705166-4359-496e-a073-654859d84709','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Pedro Ortiz','Bomba de Agua',NULL,'2026-11-28 14:17:00.000'),('0b24a55f-1611-4cf4-979d-f649e815cd19','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ia_fallback','Cliente Test',NULL,'{\"error\":\"Todos los proveedores fallaron. Último error: self-signed certificate in certificate chain\",\"attempts\":3}','2026-12-21 19:43:14.943'),('0b4226a1-5aab-4907-8269-fbd1c4aab7b2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Ana Guzmán','Camilla',NULL,'2026-11-25 21:13:00.000'),('0c2e0505-8ea2-4bc5-bec8-7fc2ad77e0bb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Rosa Benítez','Tractor',NULL,'2026-12-01 22:08:00.000'),('0e77b93f-02b1-473f-8e32-8763cfe534ce','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Ana Guzmán','Tractor',NULL,'2026-12-01 18:16:00.000'),('156e2757-997f-43e6-8813-ed2f62397789','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Ana Guzmán','Bomba de Agua',NULL,'2026-12-01 14:45:00.000'),('173f46e4-db10-49fe-bc80-1efc5e2a61be','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Carlos Mendoza','Motoguadaña',NULL,'2026-11-29 13:24:00.000'),('177ea118-1bfe-40a7-80fe-b0fb40b5c3ac','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Sofía Castillo','Motoguadaña',NULL,'2026-11-22 16:52:00.000'),('1c227205-8eb8-48ed-9668-a2717fd4d721','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Pedro Ortiz','Motoguadaña',NULL,'2026-11-20 14:06:00.000'),('1fed0409-a93a-4a7a-9089-b5520dfc3fdb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Carlos Mendoza','Camilla',NULL,'2026-11-21 15:33:00.000'),('220f4356-90c2-470b-9476-2f67363a125e','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Diego Ramírez','Tractor',NULL,'2026-11-22 20:46:00.000'),('26059730-6bfe-4e30-b5cb-dd3916e86fdc','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Pedro Ortiz','Tractor',NULL,'2026-11-27 20:57:00.000'),('26fc9b0b-b67b-404f-9c71-46671f13e18e','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Carlos Mendoza','Camilla',NULL,'2026-11-25 21:15:00.000'),('32348df4-21c3-4ec4-b29a-2e76dfbf45ea','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Luis Paredes','Tractor',NULL,'2026-11-28 15:31:00.000'),('353ebbb5-91a7-4ff7-9f98-2bc2026dcece','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Rosa Benítez','Camilla',NULL,'2026-11-25 17:38:00.000'),('36023a0a-9e6f-4a17-8bd6-42fb90a0cba0','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Diego Ramírez','Motoguadaña',NULL,'2026-11-27 22:24:00.000'),('38671d71-2476-40ad-a7c8-9ea11f165762','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','María López','Tractor',NULL,'2026-11-28 17:01:00.000'),('3955a409-18da-4b71-96ab-3b55a2833b65','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Sofía Castillo','Motoguadaña',NULL,'2026-11-26 19:09:00.000'),('3a56890d-0305-4a74-b4b9-7448975ed7d4','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Pedro Ortiz','Motoguadaña',NULL,'2026-11-24 18:05:00.000'),('3d987915-d99f-48ed-afde-ded0b638f16b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Diego Ramírez','Bomba de Agua',NULL,'2026-11-24 13:51:00.000'),('404e89c9-1b98-4792-87fb-3ba135f390b2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','María López','Tractor',NULL,'2026-11-26 16:04:00.000'),('41658025-66f1-4cfa-8a3c-b40e4e798d2a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','María López','Tractor',NULL,'2026-11-30 19:50:00.000'),('4391fd6f-153f-4391-9bb2-d8b63618b73d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Ana Guzmán','Triciclo',NULL,'2026-11-30 22:34:00.000'),('465c11e4-6daa-47b0-b9de-9118bc115075','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Carlos Mendoza','Camilla',NULL,'2026-12-01 19:50:00.000'),('47e4c0fc-cb02-4ec0-a591-1f261f153527','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Sofía Castillo','Bomba de Agua',NULL,'2026-11-27 21:33:00.000'),('4b6baa09-f2ee-4246-9b95-57a979b40c55','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Bomba de Agua',NULL,'2026-12-01 15:03:00.000'),('4c41717e-e5b2-4383-95ca-a358b85cff35','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Pedro Ortiz','Bomba de Agua',NULL,'2026-11-26 20:49:00.000'),('52d1c119-9364-4d5c-965d-c95838e54962','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Diego Ramírez','Triciclo',NULL,'2026-11-26 14:26:00.000'),('53f5ad81-69cb-4c1a-b603-2870010e5267','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Luis Paredes','Triciclo',NULL,'2026-11-21 14:07:00.000'),('555c652c-4edf-4bf2-850f-56b21350a645','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Diego Ramírez','Motoguadaña',NULL,'2026-11-24 17:21:00.000'),('57edfe3c-67cf-4d5e-8130-b221b0cbb4f7','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Motoguadaña',NULL,'2026-11-23 20:22:00.000'),('5b404246-6b66-48da-ad5b-1d79a2132209','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Luis Paredes','Motoguadaña',NULL,'2026-11-25 17:42:00.000'),('5c51a8e3-6616-4930-a53a-538327d0690d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Pedro Ortiz','Triciclo',NULL,'2026-11-22 15:02:00.000'),('5ef4fd1d-5a09-46d3-b19f-b4a75c3599f0','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Sofía Castillo','Triciclo',NULL,'2026-11-23 22:52:00.000'),('5f371398-2be3-4177-a8da-e9b8ac1364c5','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Pedro Ortiz','Tractor',NULL,'2026-12-01 15:32:00.000'),('6174f65d-dae0-4614-ad1f-77f209ba9407','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','María López','Triciclo',NULL,'2026-11-20 22:58:00.000'),('626a3673-7aaf-4ff2-a68b-f9718c454d77','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Luis Paredes','Triciclo',NULL,'2026-11-26 13:25:00.000'),('6f0cfeea-4fbe-4aa9-9507-2d2aadfd9f51','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Carlos Mendoza','Camilla',NULL,'2026-11-20 13:17:00.000'),('75acf540-0b9c-4b54-85e1-2c3ed652c40a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Ana Guzmán','Motoguadaña',NULL,'2026-11-25 13:13:00.000'),('7674f381-51ec-4697-a7d0-4193ce56a41d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Diego Ramírez','Triciclo',NULL,'2026-11-22 19:26:00.000'),('7aadbaa2-bdd5-4b26-bc77-b53407647870','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Luis Paredes','Triciclo',NULL,'2026-11-26 19:29:00.000'),('7ad88f76-14c7-4103-8ae2-987a5b8778a3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ia_fallback','Cliente Test',NULL,'{\"error\":\"Todos los proveedores fallaron. Último error: self-signed certificate in certificate chain\",\"attempts\":3}','2026-12-21 19:43:44.223'),('7cfb3d8c-a229-4c5a-af8b-5de611a1ee6b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Sofía Castillo','Motoguadaña',NULL,'2026-11-29 22:26:00.000'),('81b73cdc-d359-461e-a3a3-c51575cece19','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Triciclo',NULL,'2026-11-22 19:07:00.000'),('821e2cce-ce09-435d-97c4-cf96ff89eb65','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ia_error','Cliente Test',NULL,'{\"provider\":\"groq\",\"model\":\"llama-3.3-70b-versatile\",\"latencyMs\":0,\"tokensUsed\":0,\"attempts\":3}','2026-12-07 20:53:07.551'),('834d2fea-5b89-45dc-a5cb-e0ad84aa4205','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Rosa Benítez','Motoguadaña',NULL,'2026-11-25 17:55:00.000'),('871eca0d-d36a-468a-9e5f-c0a69bcdded2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Sofía Castillo','Motoguadaña',NULL,'2026-11-21 17:30:00.000'),('87e4de79-ae75-4a38-8bac-67cc14a5a34e','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Diego Ramírez','Camilla',NULL,'2026-11-25 16:18:00.000'),('8989aaef-b7d1-4358-9547-42e90f699e50','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Ana Guzmán','Triciclo',NULL,'2026-11-24 13:24:00.000'),('89a50076-06ca-473f-a545-d4fdc6059b8b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','María López','Tractor',NULL,'2026-11-25 21:34:00.000'),('8a88fbe8-f28d-4771-a670-54ef5c6c79bb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Pedro Ortiz','Triciclo',NULL,'2026-11-26 19:19:00.000'),('90becef2-b1a8-4a3c-9450-d5d6450d875a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Carlos Mendoza','Camilla',NULL,'2026-11-20 13:13:00.000'),('91a78b72-6508-4c5b-a5ef-a3d4673216f1','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Luis Paredes','Motoguadaña',NULL,'2026-11-28 16:02:00.000'),('98280621-0e52-4fef-8b3d-cd9dbdfb9d22','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','María López','Tractor',NULL,'2026-11-27 20:03:00.000'),('9e2c6a33-bbf5-44c7-a9f2-606165eb0c59','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Luis Paredes','Tractor',NULL,'2026-11-25 20:04:00.000'),('9f7dffa0-8e64-4388-90f9-d4022c1d8382','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ia_fallback','Cliente Test',NULL,'{\"error\":\"Todos los proveedores fallaron. Último error: self-signed certificate in certificate chain\",\"attempts\":3}','2026-12-09 18:27:45.545'),('a4858936-bbd9-41e6-b8ba-e3ba8d4de65a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Rosa Benítez','Motoguadaña',NULL,'2026-12-01 18:26:00.000'),('a49e68cf-3296-4510-ac50-c0095561bf0c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Sofía Castillo','Tractor',NULL,'2026-11-23 17:22:00.000'),('a669e834-4b29-449b-9c99-e18dfffddc05','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Carlos Mendoza','Motoguadaña',NULL,'2026-12-01 15:03:00.000'),('a758985e-a862-47bd-bb25-fc90b0767415','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Diego Ramírez','Camilla',NULL,'2026-11-23 21:37:00.000'),('aa14758f-0f52-458d-ba5e-55c6ef1a489e','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','María López','Tractor',NULL,'2026-11-22 15:41:00.000'),('ae17062f-b5db-4b42-be39-8fd3c56e490c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Carlos Mendoza','Bomba de Agua',NULL,'2026-12-01 22:29:00.000'),('af3913a1-f5b8-42e1-933a-33d5d1f4cb83','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Pedro Ortiz','Bomba de Agua',NULL,'2026-11-22 13:37:00.000'),('b844b0b8-1cca-44c8-ad32-458d8329ff8f','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Camilla',NULL,'2026-11-28 15:48:00.000'),('b9d5f058-16c4-463a-9add-4467ee3e8aac','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Luis Paredes','Triciclo',NULL,'2026-11-23 21:37:00.000'),('bbca8528-8b65-4224-9f30-157fd5797385','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Ana Guzmán','Triciclo',NULL,'2026-11-26 21:58:00.000'),('be575743-5851-47e2-bd4b-8b518675c645','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Pedro Ortiz','Tractor',NULL,'2026-11-26 17:56:00.000'),('bfde3809-08a2-43d3-a2e2-397f7e58d5ea','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Diego Ramírez','Triciclo',NULL,'2026-11-26 15:13:00.000'),('c0e06acd-3d2c-44f4-ae0d-3bdbf733ccee','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','María López','Triciclo',NULL,'2026-11-23 22:31:00.000'),('c6de764b-58e5-46fb-af87-0015fe108aeb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Rosa Benítez','Tractor',NULL,'2026-11-29 17:55:00.000'),('cc218d5e-47cb-4934-a2da-6f6d35d72b33','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Carlos Mendoza','Triciclo',NULL,'2026-11-22 22:48:00.000'),('d0306773-9482-4491-b7a5-48ec53ec540c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','Luis Paredes','Motoguadaña',NULL,'2026-11-24 15:00:00.000'),('d206aee9-45cf-4a6c-98d6-b16355f74c01','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Luis Paredes','Triciclo',NULL,'2026-11-23 17:32:00.000'),('d21305b7-414c-4cb6-a0c8-fe8f0218162b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Rosa Benítez','Camilla',NULL,'2026-11-22 22:00:00.000'),('d34a05e9-905e-410b-b2b8-7c4dc4b11660','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ia_fallback','Cliente Test',NULL,'{\"error\":\"Todos los proveedores fallaron. Último error: self-signed certificate in certificate chain\",\"attempts\":3,\"usedDefaultFallback\":true}','2026-12-08 13:28:31.201'),('d3ff3bd7-295f-4bb1-8575-be525c2f82e2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Diego Ramírez','Bomba de Agua',NULL,'2026-11-27 17:46:00.000'),('d75ac976-a25d-4d14-87c6-2a217d75dc71','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','Luis Paredes','Triciclo',NULL,'2026-12-01 14:33:00.000'),('d7ee418b-09ec-4fe7-a626-5f5cdd417ca6','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','nuevo','Ana Guzmán','Triciclo',NULL,'2026-11-25 19:48:00.000'),('da873453-0ca8-48d8-aac3-3a452af12650','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Sofía Castillo','Motoguadaña',NULL,'2026-11-28 13:37:00.000'),('e5ac58c5-f5a2-4a23-bb51-5890729c62ba','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Ana Guzmán','Triciclo',NULL,'2026-11-28 20:15:00.000'),('e810dc88-53fd-4888-9731-70a305964a1f','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Luis Paredes','Triciclo',NULL,'2026-11-29 22:19:00.000'),('e91a0ea2-11f2-4b2e-aeb6-f70a7b2ce37e','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Ana Guzmán','Triciclo',NULL,'2026-11-28 20:11:00.000'),('eb6edb73-a0af-4a3b-b722-3859f744c700','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','contesto','Carlos Mendoza','Bomba de Agua',NULL,'2026-11-26 20:56:00.000'),('ebda12ac-1b66-4452-9394-5976c6cbb495','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta','María López','Triciclo',NULL,'2026-11-22 22:50:00.000'),('eddb6cf2-005f-4577-9b53-7855ee7be650','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Carlos Mendoza','Tractor',NULL,'2026-11-21 19:25:00.000'),('ee65f1ea-d8ee-41e5-b4fc-6d5eec525784','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Rosa Benítez','Bomba de Agua',NULL,'2026-11-23 16:30:00.000'),('f2f8285b-2680-4d4d-b716-34c5d1d08429','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','respondido','María López','Bomba de Agua',NULL,'2026-11-24 20:22:00.000'),('f47bb3d0-f114-4204-b05c-868bce90c7a3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Sofía Castillo','Bomba de Agua',NULL,'2026-11-25 19:25:00.000'),('f685d429-d68f-49c7-94c4-b97cb18912f6','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Sofía Castillo','Bomba de Agua',NULL,'2026-11-25 18:12:00.000'),('f8675713-1604-454b-a4f8-51ae1ebb7feb','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','caliente','Ana Guzmán','Tractor',NULL,'2026-11-30 17:23:00.000'),('f90bc625-e3fa-4b94-bd10-b233e8c569f0','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','cita','Rosa Benítez','Triciclo',NULL,'2026-11-21 19:58:00.000');
/*!40000 ALTER TABLE `metric_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `packages`
--

DROP TABLE IF EXISTS `packages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `packages` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `productId` varchar(191) DEFAULT NULL,
  `name` varchar(191) NOT NULL,
  `type` varchar(191) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `packages_tenantId_type_idx` (`tenantId`,`type`),
  KEY `packages_productId_fkey` (`productId`),
  CONSTRAINT `packages_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `packages_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `packages`
--

LOCK TABLES `packages` WRITE;
/*!40000 ALTER TABLE `packages` DISABLE KEYS */;
INSERT INTO `packages` VALUES ('fc026e0c-0471-4bce-8a73-89110983506b','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','afde306c-381e-4ec7-927b-eceb38bc7060','Media ejemplofinal','product',1,'2026-11-30 22:38:50.656','2026-11-30 22:38:50.656');
/*!40000 ALTER TABLE `packages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `product_models`
--

DROP TABLE IF EXISTS `product_models`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `product_models` (
  `id` varchar(191) NOT NULL,
  `productId` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `price` decimal(10,2) NOT NULL,
  `cashPrice` decimal(10,2) DEFAULT NULL,
  `creditPrice` decimal(10,2) DEFAULT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `order` int(11) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `product_models_productId_name_key` (`productId`,`name`),
  CONSTRAINT `product_models_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `product_models`
--

LOCK TABLES `product_models` WRITE;
/*!40000 ALTER TABLE `product_models` DISABLE KEYS */;
INSERT INTO `product_models` VALUES ('1d54aa32-3c97-4825-bb8a-a56d18f27ac2','9251723a-b971-4bac-8381-84957ee90de6','Mini 12HP',2800.00,2600.00,3100.00,4,1,1,'2026-12-01 22:28:16.835','2026-12-01 22:28:16.835'),('2b6b4e95-f838-4edf-8d5a-23b635ec05a9','78c45101-74d5-48c1-b032-38a9d50b72b4','S7 Pro',550.00,510.00,590.00,5,1,3,'2026-12-01 22:28:16.814','2026-12-01 22:28:16.814'),('36413365-2fcb-4e6b-a3b1-26603d61b599','13ea6dd2-6f38-4e1a-829b-39aafddc8b1a','Hidráulica',450.00,420.00,490.00,6,1,3,'2026-12-01 22:28:16.828','2026-12-01 22:28:16.828'),('4d784707-25be-4f05-9fdd-89f00bd4a7e9','52e57c5f-ceda-40ca-a4b5-50d6bf493c09','52cc Pro',220.00,200.00,245.00,15,1,2,'2026-12-01 22:28:16.847','2026-12-01 22:28:16.847'),('62ccb68f-88ed-456c-a4f6-b50ccc7dd382','219e3938-b4e2-4f98-aa11-4aeb9afa117d','2 pulgadas',180.00,165.00,200.00,10,1,1,'2026-12-01 22:28:16.852','2026-12-01 22:28:16.852'),('6e854691-567d-4555-8722-316a9642a936','78c45101-74d5-48c1-b032-38a9d50b72b4','S7',450.00,420.00,490.00,8,1,2,'2026-12-01 22:28:16.810','2026-12-01 22:28:16.810'),('76fe2174-f2a9-4ed5-9e9d-94602090a80c','78c45101-74d5-48c1-b032-38a9d50b72b4','Plegable',480.00,450.00,520.00,3,1,4,'2026-12-01 22:28:16.816','2026-12-01 22:28:16.816'),('b65756d0-5c64-49f0-b379-a8e4e88a2b89','78c45101-74d5-48c1-b032-38a9d50b72b4','S5',350.00,320.00,380.00,15,1,1,'2026-12-01 22:28:16.807','2026-12-01 22:28:16.807'),('c07de5d1-debf-4838-acc2-dcd80e70177b','219e3938-b4e2-4f98-aa11-4aeb9afa117d','3 pulgadas',280.00,260.00,310.00,7,1,2,'2026-12-01 22:28:16.855','2026-12-01 22:28:16.855'),('c3c083c8-3e61-4c21-a4d1-f0e7707628e9','52e57c5f-ceda-40ca-a4b5-50d6bf493c09','43cc',150.00,135.00,170.00,25,1,1,'2026-12-01 22:28:16.845','2026-12-01 22:28:16.845'),('f2a35da8-f4e4-45b7-8189-7bbca0c268ff','13ea6dd2-6f38-4e1a-829b-39aafddc8b1a','Plegable',250.00,230.00,270.00,12,1,2,'2026-12-01 22:28:16.825','2026-12-01 22:28:16.825'),('fb8c1b01-dbad-4984-887a-12e7a892f648','13ea6dd2-6f38-4e1a-829b-39aafddc8b1a','Básica',180.00,160.00,200.00,20,1,1,'2026-12-01 22:28:16.823','2026-12-01 22:28:16.823'),('fd9521cb-1ab1-42f1-bc17-3fc330817b7b','9251723a-b971-4bac-8381-84957ee90de6','25HP 4x4',5500.00,5000.00,6000.00,2,1,3,'2026-12-01 22:28:16.839','2026-12-01 22:28:16.839'),('fdabdee3-ab0f-4404-9acf-1e3a7c6aa258','9251723a-b971-4bac-8381-84957ee90de6','18HP',3500.00,3200.00,3800.00,3,1,2,'2026-12-01 22:28:16.837','2026-12-01 22:28:16.837');
/*!40000 ALTER TABLE `product_models` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `products`
--

DROP TABLE IF EXISTS `products`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `products` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `slug` varchar(191) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `order` int(11) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `description` text DEFAULT NULL,
  `image` varchar(191) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `products_tenantId_slug_key` (`tenantId`,`slug`),
  KEY `products_tenantId_idx` (`tenantId`),
  CONSTRAINT `products_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `products`
--

LOCK TABLES `products` WRITE;
/*!40000 ALTER TABLE `products` DISABLE KEYS */;
INSERT INTO `products` VALUES ('13ea6dd2-6f38-4e1a-829b-39aafddc8b1a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Camilla','camilla',1,2,'2026-12-01 22:28:16.820','2026-12-01 22:28:16.820',NULL,NULL),('219e3938-b4e2-4f98-aa11-4aeb9afa117d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Bomba de Agua','bomba-agua',1,5,'2026-12-01 22:28:16.849','2026-12-01 22:28:16.849',NULL,NULL),('52e57c5f-ceda-40ca-a4b5-50d6bf493c09','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Motoguadaña','motoguadana',1,4,'2026-12-01 22:28:16.842','2026-12-01 22:28:16.842',NULL,NULL),('78c45101-74d5-48c1-b032-38a9d50b72b4','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Triciclo','triciclo',1,1,'2026-12-01 22:28:16.799','2026-12-01 22:28:16.799',NULL,NULL),('9251723a-b971-4bac-8381-84957ee90de6','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Tractor','tractor',1,3,'2026-12-01 22:28:16.831','2026-12-01 22:28:16.831',NULL,NULL),('afde306c-381e-4ec7-927b-eceb38bc7060','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ejemplofinal','ejemplofinal',1,0,'2026-11-30 22:38:41.726','2026-12-01 15:12:13.649','¡Hola! 👋 Estoy vendiendo mi [Marca y Modelo del celular], funciona al 100 % y está en excelente estado.\n\n📱 Detalles principales:\n\nCapacidad: [Ej. 128 GB / 256 GB] de almacenamiento | [Ej. 8 GB] de RAM\n\nBatería: [Ej. 92 % de condición / dura todo el día sin problema]\n\nEstado estético: [Ej. Sin rayones en pantalla, siempre usado con mica y estuche]\n\nIncluye: [Ej. Caja, cargador original y estuche]\n\nLibre de fábrica: Sí, funciona con cualquier operadora.\n\n💰 Precio: $[Monto] (ligeramente negociable / precio fijo)\n📍 Entrega: [Ej. Entrega en persona en zona céntrica / a coordinar]\n\nSi te interesa o quieres ver más fotos o un video de su funcionamiento, escríbeme por aquí. ¡Saludos!','/uploads/3231ceb7-9ed7-4db4-a6bf-9cc65fe00472/image/bc06eafa-10f6-4a1b-9e96-157e384d2f46.jpeg');
/*!40000 ALTER TABLE `products` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `promotions`
--

DROP TABLE IF EXISTS `promotions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `promotions` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `content` text NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `startsAt` datetime(3) DEFAULT NULL,
  `endsAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `promotions_tenantId_idx` (`tenantId`),
  CONSTRAINT `promotions_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `promotions`
--

LOCK TABLES `promotions` WRITE;
/*!40000 ALTER TABLE `promotions` DISABLE KEYS */;
INSERT INTO `promotions` VALUES ('81973c19-c1f0-4805-998f-0367bb297eb3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Navidad 2026','Aprovecha nuestros precios especiales de Navidad! Triciclos desde $320 y envío gratis a todo el Ecuador.',1,'2026-12-01 00:00:00.000','2026-12-31 00:00:00.000','2026-11-27 03:03:50.506','2026-11-27 03:03:50.506'),('fd6f3b06-410d-4831-8059-0d9bddff8d0a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Navidad 2026','Aprovecha nuestros precios especiales de Navidad! Triciclos desde $320 y envío gratis a todo el Ecuador.',1,'2026-12-01 00:00:00.000','2026-12-31 00:00:00.000','2026-12-01 22:28:17.014','2026-12-01 22:28:17.014');
/*!40000 ALTER TABLE `promotions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `rules`
--

DROP TABLE IF EXISTS `rules`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `rules` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `key` varchar(191) NOT NULL,
  `value` text NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `isDefault` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `rules_tenantId_key_key` (`tenantId`,`key`),
  KEY `rules_isDefault_idx` (`isDefault`),
  CONSTRAINT `rules_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `rules`
--

LOCK TABLES `rules` WRITE;
/*!40000 ALTER TABLE `rules` DISABLE KEYS */;
INSERT INTO `rules` VALUES ('1e930ac2-335c-4388-8932-b227ca680343','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','no_disculpe','true',1,'2026-11-27 03:03:50.277','2026-12-02 22:44:03.943',1),('6bfb6408-46c0-4465-a20e-203cc30f9e15','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','max_levanta_3','Máximo 3 intentos de levanta muertos por contacto. Después marcarlo como muerto definitivo.',1,'2026-11-27 03:03:50.285','2026-11-27 03:03:50.285',0),('8ea6be38-63a2-4695-b943-de39d5bc535d','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','ai_enabled','true',1,'2026-12-02 22:36:27.766','2026-12-02 22:36:27.766',0),('8f58aad7-3615-433b-bc78-3e952a1871b2','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','no_cold_messages','Nunca enviar mensajes a números que no nos han escrito primero.',1,'2026-11-27 03:03:50.288','2026-11-27 03:03:50.288',0),('edb5aa94-98fe-4952-958b-98b8ee115bef','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','business_hours_only','Solo enviar mensajes proactivos dentro del horario de atención. Respuestas a mensajes del cliente sí se permiten fuera de horario.',1,'2026-11-27 03:03:50.281','2026-12-02 21:56:20.943',0);
/*!40000 ALTER TABLE `rules` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `templates`
--

DROP TABLE IF EXISTS `templates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `templates` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `step` varchar(191) NOT NULL,
  `product` varchar(191) DEFAULT NULL,
  `content` text NOT NULL,
  `order` int(11) NOT NULL DEFAULT 0,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `isDefault` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `templates_tenantId_step_idx` (`tenantId`,`step`),
  KEY `templates_isDefault_idx` (`isDefault`),
  CONSTRAINT `templates_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `templates`
--

LOCK TABLES `templates` WRITE;
/*!40000 ALTER TABLE `templates` DISABLE KEYS */;
INSERT INTO `templates` VALUES ('0adf831f-e1bb-4c84-8513-cd8c14451119','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','price',NULL,'Los precios de {producto}:\n{precios}\n\n¿Le gustaría separar uno? Podemos coordinar una llamada para darle más detalles.',0,1,'2026-11-27 03:03:50.252','2026-11-27 03:03:50.252',0),('0d308ef8-43d5-454f-8cde-8b0f6473375f','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','greeting',NULL,'Buenas! Gracias por comunicarse con Grucoaweb. ¿De qué ciudad nos contacta?',1,1,'2026-12-01 22:28:16.861','2026-12-01 22:28:16.861',0),('13d81b88-1b84-40e5-8440-a205dcb43578','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','city',NULL,'Perfecto, {ciudad}! Le comento que hacemos envíos a todo el país. ¿Qué producto le interesa?',0,1,'2026-11-27 03:03:50.241','2026-11-27 03:03:50.241',0),('18de3a99-d4d1-4354-b8e3-71d67efc61d4','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','package',NULL,'Le muestro nuestro catálogo de {producto}. ¿Para qué uso lo necesita?',0,1,'2026-12-01 22:28:16.866','2026-12-01 22:28:16.866',0),('2e4af2db-68a1-4253-840f-8989d0af3bc3','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta',NULL,'Buenas! Soy de Grucoaweb. Recuerdo que estaba interesado en {producto}. Tenemos stock disponible y precios especiales. ¿Le interesa?',1,1,'2026-12-01 22:28:16.878','2026-12-01 22:28:16.878',0),('53553d14-9c09-4c26-aa56-c2757b7c48f9','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','close',NULL,'Le puedo agendar una llamada con nuestro asesor. ¿Qué horario le conviene?',0,1,'2026-11-27 03:03:50.254','2026-11-27 03:03:50.254',0),('5ad3799a-9610-430f-9cd5-945ddafd950a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta',NULL,'Buenas! Soy de Grucoaweb. Recuerdo que estaba interesado en {producto}. Tenemos stock disponible y precios especiales. ¿Le interesa?',1,1,'2026-11-27 03:03:50.261','2026-11-27 03:03:50.261',0),('65f83462-f282-44f7-82d6-25be24411167','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','use',NULL,'Excelente, para ese uso le recomiendo el modelo {modelo}. Le comparto los precios:',0,1,'2026-12-01 22:28:16.868','2026-12-01 22:28:16.868',0),('66ee8b1f-86a9-41a1-85a1-4ec989642253','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','greeting',NULL,'Buenas! Gracias por comunicarse con Grucoaweb. ¿De qué ciudad nos contacta?',1,1,'2026-11-27 03:03:50.234','2026-11-27 03:03:50.234',0),('746a33b9-46f9-44fb-b9aa-6842ed030c95','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','price',NULL,'Los precios de {producto}:\n{precios}\n\n¿Le gustaría separar uno? Podemos coordinar una llamada para darle más detalles.',0,1,'2026-12-01 22:28:16.871','2026-12-01 22:28:16.871',0),('888810b0-9acc-49de-9ae6-11b62179b812','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta',NULL,'Hola! Le escribo de Grucoaweb. Hace un tiempo nos consultó por {producto}. Tenemos nuevas promociones que le pueden interesar. ¿Le comparto?',0,1,'2026-12-01 22:28:16.876','2026-12-01 22:28:16.876',0),('888b71d7-46ac-46de-b3e7-c711cccc3202','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','greeting',NULL,'Hola! Bienvenido a Grucoaweb. Tenemos la mejor maquinaria agrícola del Ecuador. ¿De qué ciudad nos escribe?',0,1,'2026-11-27 03:03:50.227','2026-11-27 03:03:50.227',0),('8bf3c656-b334-4fff-8c00-13893a3ed63f','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','greeting',NULL,'Hola! Bienvenido a Grucoaweb. Tenemos la mejor maquinaria agrícola del Ecuador. ¿De qué ciudad nos escribe?',0,1,'2026-12-01 22:28:16.857','2026-12-01 22:28:16.857',0),('9e2847cd-fe89-411a-82c0-e0b5e844ddd4','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','price',NULL,'Claro le envío en este momento',0,1,'2026-12-02 21:28:35.165','2026-12-02 21:28:35.165',0),('adff47cf-5638-4bf2-8872-5d1cc1f59e76','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','package',NULL,'Le muestro nuestro catálogo de {producto}. ¿Para qué uso lo necesita?',0,1,'2026-11-27 03:03:50.244','2026-11-27 03:03:50.244',0),('b3bb8036-0983-483b-b1c5-9cf8c9dbf33c','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','greeting',NULL,'Que mas ve',0,1,'2026-12-02 21:29:27.537','2026-12-02 21:29:27.537',1),('d647dd86-aa16-4576-ac05-f968fcca71d0','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','city',NULL,'Perfecto, {ciudad}! Le comento que hacemos envíos a todo el país. ¿Qué producto le interesa?',0,1,'2026-12-01 22:28:16.863','2026-12-01 22:28:16.863',0),('e1aef666-27a8-4d10-88bb-181fc3a744cc','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','use',NULL,'Excelente, para ese uso le recomiendo el modelo {modelo}. Le comparto los precios:',0,1,'2026-11-27 03:03:50.248','2026-11-27 03:03:50.248',0),('e7985828-eff4-4171-8021-a11245b3affc','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','close',NULL,'Le puedo agendar una llamada con nuestro asesor. ¿Qué horario le conviene?',0,1,'2026-12-01 22:28:16.873','2026-12-01 22:28:16.873',0),('ee5960e0-ba8b-483d-8ac5-569cf36c3d8a','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','levanta',NULL,'Hola! Le escribo de Grucoaweb. Hace un tiempo nos consultó por {producto}. Tenemos nuevas promociones que le pueden interesar. ¿Le comparto?',0,1,'2026-11-27 03:03:50.257','2026-11-27 03:03:50.257',0);
/*!40000 ALTER TABLE `templates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tenants`
--

DROP TABLE IF EXISTS `tenants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tenants` (
  `id` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `slug` varchar(191) NOT NULL,
  `phone` varchar(191) DEFAULT NULL,
  `token` varchar(128) NOT NULL,
  `plan` varchar(191) NOT NULL DEFAULT 'basic',
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `expiresAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `tenants_slug_key` (`slug`),
  UNIQUE KEY `tenants_token_key` (`token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tenants`
--

LOCK TABLES `tenants` WRITE;
/*!40000 ALTER TABLE `tenants` DISABLE KEYS */;
INSERT INTO `tenants` VALUES ('3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','Grucoaweb','grucoaweb','593999099099','rist_8431c657fe8f4746a5aeecc4e9161e1e','pro',1,NULL,'2026-11-27 03:03:49.638','2026-11-27 03:03:49.638');
/*!40000 ALTER TABLE `tenants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(191) NOT NULL,
  `email` varchar(191) NOT NULL,
  `password` varchar(191) NOT NULL,
  `name` varchar(191) NOT NULL,
  `role` enum('ADMIN','CLIENT','VIEWER') NOT NULL DEFAULT 'CLIENT',
  `pin` varchar(10) DEFAULT NULL,
  `tenantId` varchar(191) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_key` (`email`),
  KEY `users_tenantId_idx` (`tenantId`),
  CONSTRAINT `users_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('abf75ed8-87b3-4238-b27b-3f820cda45a6','grucoaweb@ejemplo.com','$2b$12$FnZMK0qB8VIskCmRAFXfNe3.KGKrpdI47.k3tMLA2xk.nvXUPXIiK','Cliente Grucoaweb','CLIENT',NULL,'3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',1,'2026-11-27 03:03:50.134','2026-11-27 03:03:50.134'),('aed41c50-036b-40cb-b00e-efbf96595208','admin@rist.ec','$2b$12$cQnr2oIk6ydhaGUndV6rsuNJQK/l6/hFIGmO0GmEAc.6Mw1d4KSAG','RIST Admin','ADMIN',NULL,'3231ceb7-9ed7-4db4-a6bf-9cc65fe00472',1,'2026-11-27 03:03:50.128','2026-11-27 03:03:50.128');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `whatsapp_sessions`
--

DROP TABLE IF EXISTS `whatsapp_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `whatsapp_sessions` (
  `id` varchar(191) NOT NULL,
  `tenantId` varchar(191) NOT NULL,
  `type` varchar(191) NOT NULL,
  `status` varchar(191) NOT NULL DEFAULT 'disconnected',
  `phone` varchar(191) DEFAULT NULL,
  `lastPing` datetime(3) DEFAULT NULL,
  `userAgent` varchar(191) DEFAULT NULL,
  `ipAddress` varchar(45) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `whatsapp_sessions_tenantId_idx` (`tenantId`),
  CONSTRAINT `whatsapp_sessions_tenantId_fkey` FOREIGN KEY (`tenantId`) REFERENCES `tenants` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `whatsapp_sessions`
--

LOCK TABLES `whatsapp_sessions` WRITE;
/*!40000 ALTER TABLE `whatsapp_sessions` DISABLE KEYS */;
INSERT INTO `whatsapp_sessions` VALUES ('8d57fbfa-9f99-4067-bbe8-a759cc6f6cee','3231ceb7-9ed7-4db4-a6bf-9cc65fe00472','extension','connected','593985075189','2026-12-07 16:52:56.943',NULL,NULL,'null','2026-12-02 19:32:57.073','2026-12-07 16:52:56.945');
/*!40000 ALTER TABLE `whatsapp_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'rist_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-21 15:02:17
