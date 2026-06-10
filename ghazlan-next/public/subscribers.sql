-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: 07 يونيو 2026 الساعة 20:26
-- إصدار الخادم: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `isp_manager`
--

-- --------------------------------------------------------

--
-- بنية الجدول `subscribers`
--

CREATE TABLE `subscribers` (
  `id` int(11) NOT NULL,
  `username` varchar(100) NOT NULL,
  `fullname` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `password` varchar(100) DEFAULT NULL,
  `plan` varchar(100) DEFAULT NULL,
  `price` int(11) DEFAULT 0,
  `balance` int(11) DEFAULT 0,
  `status` varchar(20) DEFAULT 'Active',
  `expiry_date` date DEFAULT NULL,
  `plan_name` varchar(100) DEFAULT NULL,
  `mikrotik_password` varchar(100) DEFAULT NULL,
  `profile` varchar(100) DEFAULT NULL,
  `added_by` varchar(50) DEFAULT 'admin',
  `notes` text DEFAULT NULL,
  `last_notified` datetime DEFAULT NULL,
  `total_required` decimal(10,2) DEFAULT 0.00,
  `amount_paid` decimal(10,2) DEFAULT 0.00,
  `remaining_debt` decimal(10,2) DEFAULT 0.00,
  `last_name` varchar(100) DEFAULT NULL,
  `national_id` varchar(20) DEFAULT NULL,
  `birth_date` date DEFAULT NULL,
  `plan_price` int(11) DEFAULT 0,
  `last_renewal_date` date DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COLLATE=utf8_general_ci;

--
-- إرجاع أو استيراد بيانات الجدول `subscribers`
--

INSERT INTO `subscribers` (`id`, `username`, `fullname`, `phone`, `password`, `plan`, `price`, `balance`, `status`, `expiry_date`, `plan_name`, `mikrotik_password`, `profile`, `added_by`, `notes`, `last_notified`, `total_required`, `amount_paid`, `remaining_debt`, `last_name`, `national_id`, `birth_date`, `plan_price`, `last_renewal_date`) VALUES
(1, 'foad@2001', 'اسماعيل العابدي ', '963930408499', '20012001', NULL, 900, 0, 'active', '2026-07-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0305006886', '1999-02-01', 0, NULL),
(2, 'omar@1992', 'بشرى رفيق السيبي ', '963930922425', '19921992', NULL, 1500, 0, 'active', '2026-06-10', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060005647', '1999-03-01', 0, NULL),
(3, 'alaa.suan@gazlan.sy', 'محمد خير صوان ', '963932765916', '19961996', NULL, 900, 0, 'active', '2026-06-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306003889', '1964-07-10', 0, NULL),
(4, 'khaled-8hajj@runnet.sy', 'خالد صبحي الحجار', '963981407095', 'VRYTDD', NULL, 1500, 0, 'active', '2026-06-30', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03048576886', '1999-01-01', 0, NULL),
(5, 'ahmadrajab@gazlan.sy', 'احمد عبد الكريم رجب', '963939717244', '19961996', NULL, 1500, 0, 'active', '2026-05-19', '4M', NULL, NULL, 'admin', NULL, NULL, 150000.00, 150000.00, 0.00, NULL, '03060006858', '1998-03-03', 0, NULL),
(6, 'abdarhman@222', 'عبد الرحمان عوض', '963930814765', '222222', NULL, 900, 0, 'active', '2026-07-02', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0203985848', '1995-01-01', 0, NULL),
(7, 'abd.mntlb@gazlan.sy', 'مركز شيخ ديب', '963988053465', '889889', NULL, 900, 0, 'active', '2026-07-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03049587123', '1993-02-01', 0, NULL),
(8, 'mhm.lbes@gazlan.sy', 'محمد ركان لبيس', '963980057167', '19961996', NULL, 2100, 0, 'active', '2026-05-31', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '01038477575', '1998-03-01', 0, NULL),
(9, 'esmael.z@gazlan.sy', 'اسماعيل زيتون', '963955908573', '666555', NULL, 900, 0, 'active', '2026-06-30', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03340009897', '1988-01-03', 0, NULL),
(10, 'wafe@gazlan.sy', 'وافي محمود العايدي ', '963992968168', '129921', NULL, 1500, 0, 'active', '2026-06-30', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008467', '1978-04-01', 0, NULL),
(11, '1234567', 'جهاد العابدي', '963991381205', '1234567', NULL, 900, 0, 'active', '2026-06-30', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '010238475756', '1976-02-04', 0, NULL),
(12, 'alaa.lbes@gazlan.sy', 'علاء عيسى لبيس', '963994079278', '19941994', NULL, 2100, 0, 'active', '2026-06-30', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306008688', '1994-01-01', 0, NULL),
(14, 'anam.at@gazlan.sy', 'انعام محمود الاطراش', '963992841170', '345543', NULL, 900, 0, 'active', '2026-07-05', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060009686', '1995-02-01', 0, NULL),
(15, 'moham-8zana@gazlan.sy', 'محمد عيسى زانه', '963988421701', '234432', NULL, 1500, 0, 'active', '2026-07-06', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306000596', '1998-01-04', 0, NULL),
(16, 'zana-3zana@runnet.sy', 'نور زانة', '963930415416', 'IKAFVN', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060004759', '1998-06-08', 0, NULL),
(19, 'mus.rajab@gazlan.sy', 'مصطفى احمد رجب', '963981290100', '456654', NULL, 1500, 0, 'active', '2026-06-12', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03050400485', '1996-03-03', 0, NULL),
(20, 'gazel@gazlan.sy', 'غزيل غزيل', '963933854349', '101010', NULL, 900, 0, 'active', '2026-05-26', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03076059586', '1998-01-01', 0, NULL),
(21, '888', 'مكتب غزلان نت ', '963966655202', '888', NULL, 3600, 0, 'active', '2026-07-15', '16M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '', '0000-00-00', 0, NULL),
(22, 'ali.rajab@gazlan.sy', 'علي رجب', '963938678578', '234432', NULL, 1500, 0, 'active', '2026-06-30', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306005855', '1998-01-01', 0, NULL),
(26, 'yahya-8mas@runnet.sy', 'يحيى احمد المصري', '963991792008', 'NVHXRT', NULL, 2100, 0, 'active', '2026-06-08', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060048576', '1998-04-05', 0, NULL),
(27, 'ahmed-8hab@runnet.sy', 'احمد طالب الحبراصي', '963997549814', 'RMCGTW', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0305068686', '1995-01-01', 0, NULL),
(28, 'nizam88-kh@runnet.sy', 'نظام الدين خليف', '963991543928', 'FVBQBW', NULL, 2100, 0, 'active', '2026-06-30', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008585', '1997-01-05', 0, NULL),
(29, 'nour-88dab@runnet.sy', 'نور الدين ضبعان', '963933944727', 'KFQHZT', NULL, 1500, 0, 'active', '2026-06-08', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03050204858', '1978-05-05', 0, NULL),
(30, 'mahamoud@gazlan.sy', 'محمود محمد محمد', '963980562902', '626767', NULL, 900, 0, 'active', '2026-06-14', '2M', NULL, NULL, 'admin', NULL, '2026-03-14 00:00:00', 0.00, 0.00, 900.00, '', '01004848575', '1998-01-03', 0, NULL),
(32, 'muh.alma@gazlan.sy', 'محمد المصري ', '963934221783', '554669', NULL, 900, 0, 'active', '2026-07-01', '2M', NULL, NULL, 'admin', NULL, '2026-03-12 00:00:00', 0.00, 0.00, 0.00, '', '03505598643', '1998-02-01', 0, NULL),
(34, 'ayham-8haj@runnet.sy', 'ايهم قاسم الحجار', '963936042002', 'IKFGVW', NULL, 900, 0, 'active', '2026-07-03', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0203048586', '1978-04-04', 0, NULL),
(35, '336699', 'غزلان نت ', '963966655202', '336699', NULL, 0, 0, 'active', '2026-06-22', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '', '0000-00-00', 0, NULL),
(36, 'wael@gazlan.sy', 'وائل شحادة عوض', '963933320585', '848916', NULL, 1500, 0, 'active', '2026-07-01', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060009483', '1970-02-01', 0, NULL),
(37, 'muh.baba@gazlan.sy', 'محمد جمال البابا', '963944342328', '436453', NULL, 3600, 0, 'active', '2026-06-20', '16M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03074784757', '1967-02-02', 0, NULL),
(38, 'kalel.farh@gazlan.sy', 'خليل محمد فرح', '963981875092', '646728', NULL, 1500, 0, 'active', '2026-06-25', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0485058685', '1997-01-01', 0, NULL),
(39, 'ziad.adb@gazlan.sy', 'ذياد ابراهيم عبد النبي', '963988047058', '662626', NULL, 900, 0, 'active', '2026-06-08', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060003745', '1980-02-04', 0, NULL),
(42, 'muh.moner@gazlan.sy', 'محمد منير العبادي', '963935400153', '636638', NULL, 2100, 0, 'active', '2026-06-13', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '01020384854', '1998-03-01', 0, NULL),
(43, 'azoa@gazlan.sy', 'سلام عزو الحجار ', '963985312506', '551661', NULL, 1500, 0, 'active', '2026-06-04', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '030600045742', '1999-09-19', 0, NULL),
(44, 'basel.o@gazlan.sy', 'باسل سمير عثمان', '963941390021', '548916', NULL, 900, 0, 'active', '2026-07-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '0306000686', '1987-02-02', 0, NULL),
(45, 'tara.atr@gazlan.sy', 'مروه خلدون سكران', '963980397149', '455466', NULL, 900, 0, 'active', '2026-07-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306005848', '1999-01-01', 0, NULL),
(46, 'aekmt.chla@gazlan.sy', 'حكمت عزات شلحه', '963991022655', '233244', NULL, 1500, 0, 'active', '2026-06-08', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03045857575', '1998-03-01', 0, NULL),
(47, 'amar@gazlan.sy', 'باسم سعد الدين رمضان', '963969841770', '426681', NULL, 1500, 0, 'active', '2026-06-14', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306000957', '1989-03-01', 0, NULL),
(48, '0936727541', '0936727541', '963956188242', '0936727541', NULL, 2100, 0, 'active', '2026-06-04', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060002736', '1993-01-01', 0, NULL),
(49, 'luae.t@gazlan.sy', 'كازية الوطن ', '963947776818', '849613', NULL, 2100, 0, 'active', '2026-06-14', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '01030847857', '1997-03-03', 0, NULL),
(50, 'muhm.rajab@gazlan.sy', 'محمد خالد رجب', '963991337253', 'SQRKRO', NULL, 1500, 0, 'active', '2026-06-08', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060005170', '1987-04-04', 0, NULL),
(52, 'sleman.f@gazlan.sy', 'سليمان خالد فليفل', '963991658436', '627287', NULL, 1500, 0, 'active', '2026-06-07', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060598475', '1987-01-05', 0, NULL),
(54, 'adnan.m@gazlan.sy', 'عدنان شلحة', '963992750946', '254819', NULL, 1500, 0, 'active', '2026-06-09', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060059576', '1996-01-01', 0, NULL),
(55, 'habeba@gazlan.sy', 'حبيبة يوسف الحجار', '963997080628', '948463', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306600879', '1998-03-01', 0, NULL),
(56, 'yasmin3@runnet.sy', 'ياسمين يوسف الحجار', '963983302914', 'YJKZQY', NULL, 2100, 0, 'active', '2026-06-17', '8M', NULL, NULL, 'admin', NULL, '2026-03-14 00:00:00', 0.00, 0.00, 0.00, NULL, '03060007394', '1996-03-04', 0, NULL),
(57, 'amen.kas@gazlan.sy', 'أمين احمد قاسم ', '963983788538', '789632', NULL, 900, 0, 'active', '2026-06-15', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0300696858', '1997-02-01', 0, NULL),
(58, 'waleed.f@gazlan.sy', 'وليد فرح', '963934105315', 'VEHJEJ', NULL, 1500, 0, 'active', '2026-06-20', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0102939586', '1996-03-04', 0, NULL),
(59, 'mus.msre@gazlan.sy', 'مصطفى احمد المصري ', '963949325977', 'KJKJDS', NULL, 900, 0, 'active', '2026-06-10', '2M', NULL, NULL, 'admin', NULL, '2026-03-12 00:00:00', 0.00, 0.00, 0.00, NULL, '0305040393', '1980-01-03', 0, NULL),
(60, 'abd.kar@gazlan.sy', 'عبد الكريم عبد النبي', '963930826124', 'JHGJHH', NULL, 900, 0, 'active', '2026-06-18', '2M', NULL, NULL, 'admin', NULL, '2026-03-12 00:00:00', 0.00, 0.00, 0.00, '', '03503298645', '1997-04-03', 0, NULL),
(61, 'baset.k@gazlan.sy', 'عبد الباسط محمد', '963954215160', 'YVDVFF', NULL, 1500, 0, 'active', '2026-06-03', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060009686', '1998-03-04', 0, NULL),
(62, 'foaz.k@gazlan.sy', ' فواز  كريم ', '963967751047', 'VBAHJE', NULL, 1500, 0, 'active', '2026-06-18', '4M', NULL, NULL, 'admin', NULL, '2026-03-12 00:00:00', 0.00, 0.00, 0.00, '', '03903902873', '0000-00-00', 0, NULL),
(66, 'ahm.nsra@gazlan.sy', 'احمد نصرا', '963997322275', 'SHDHTQ', NULL, 1500, 0, 'active', '2026-06-13', '4M', NULL, NULL, 'admin', NULL, '2026-03-12 00:00:00', 0.00, 0.00, 1500.00, '', '03903902879', '0000-00-00', 0, NULL),
(67, 'mamhd.a@gazlan.sy', 'محمد قاسم عبدلله', '963993599739', 'SESESE', NULL, 1500, 0, 'active', '2026-06-20', '4M', NULL, NULL, 'admin', NULL, '2026-03-14 00:00:00', 0.00, 0.00, 0.00, NULL, '0187737365', '1976-03-02', 0, NULL),
(69, 'asmael.f@gazlan.sy', 'إسماعيل خليل فرج', '963934156895', 'GSVFAF', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', NULL, '2026-03-14 00:00:00', 0.00, 0.00, 0.00, '', '0306006858', '1994-01-01', 150000, '2026-03-19'),
(70, 'waled.lb@gazlan.sy', 'وليد لبيس ', '963981330620', 'SDAKWD', NULL, 900, 0, 'active', '2026-06-08', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03060002518', '1980-03-02', 0, NULL),
(71, 'zakria.ali@gazlan.sy', 'زكريا محمد الحاج علي', '963950061615', 'BBSHSG', NULL, 1500, 0, 'active', '2026-06-20', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0301024758', '1999-03-04', 0, NULL),
(73, 'noura-hour@gazlan.sy', 'عمر ابراهيم الحوراني ', '963939041998', 'LNOBTB', NULL, 3600, 0, 'active', '2026-06-08', '24M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008484', '1994-01-04', 0, NULL),
(74, 'muh.bade@gazlan.sy', 'محمد دبعي', '60123419747', 'BSBGSY', NULL, 1500, 0, 'active', '2026-06-24', '4M', NULL, NULL, 'admin', NULL, '2026-03-14 00:00:00', 0.00, 0.00, 0.00, NULL, '03060004758', '0000-00-00', 0, NULL),
(75, 'musaai@runnet.sy', 'موسى بدر العايش', '963982912701', 'SEANRI', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '01020348555', '1998-01-03', 0, NULL),
(76, 'qasem.a@gazlan.sy', 'كاسم عبد النبي', '963933943512', 'BNSHAO', NULL, 1500, 0, 'active', '2026-06-25', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060004549', '1980-08-19', 0, NULL),
(78, 'khale8@runnet.sy', 'خالد عزت السيبي', '963981118143', 'BVGLWH', NULL, 1500, 0, 'active', '2026-06-09', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060098687', '1993-01-02', 0, NULL),
(79, 'saeed2@runnet.sy', 'سعيد العواصي', '963992654150', 'HECFWE', NULL, 900, 0, 'active', '2026-06-09', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060004854', '1996-01-04', 0, NULL),
(80, 'ali.asad@gazlan.sy', 'علي اسعد ', '963991192035', 'HEBGWY', NULL, 1800, 0, 'active', '2026-07-03', '6M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060004637', '0000-00-00', 0, NULL),
(82, 'yousef@gazlan.sy', 'يوسف محرم ', '963980109643', 'ASDZXC', NULL, 2100, 0, 'active', '2026-06-30', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060006732', '1980-04-03', 0, NULL),
(83, 'ahm.alaa@gazlan.sy', 'احمد العابدي ', '963966655202', 'BBSGEI', NULL, 900, 0, 'active', '2026-06-30', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060000474', '1999-02-02', 0, NULL),
(85, 'muh.daag@gazlan.sy', 'محمد زهير بعاج', '963930292630', 'HSGGST', NULL, 1500, 0, 'active', '2026-07-06', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '085048495855', '0000-00-00', 0, NULL),
(86, 'yacub@gazlan.sy', 'يعقوب عبد النبي ', '963936180510', 'ZXCVBN', NULL, 1500, 0, 'active', '2026-06-21', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03060005823', '1999-04-03', 0, NULL),
(89, 'ezn@gazlan.sy', 'يزن حسين العرمط', '963986360395', 'ASADSD', NULL, 1500, 0, 'active', '2026-06-08', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0102038485', '2000-01-01', 0, NULL),
(92, 'easar.lb@gazlan.sy', 'ياسر محمد لبيس ', '963930645947', '636379', NULL, 1500, 0, 'active', '2026-06-18', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03049596766', '2000-01-01', 0, NULL),
(93, 'matz.g@gazlan.sy', 'معتز محمد حجار', '963966655202', 'PLOKIJ', NULL, 900, 0, 'active', '2026-07-06', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, '', '03060005823', '1998-02-12', 0, NULL),
(97, 'ibrahim1@runnet.sy', 'ابراهيم الحوراني', '963933124662', 'NQJOXC', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060001344', '1973-02-15', 0, NULL),
(98, 'qasim-8hor@runnet.sy', 'قاسم الحوراني ', '963998016856', 'BLNWKF', NULL, 900, 0, 'active', '2026-06-17', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060003843', '1999-01-01', 0, NULL),
(99, 'nidalho@runnet.sy', 'نضال الحوراني ', '963932335419', 'TDGOPM', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060001468', '1997-11-19', 0, NULL),
(104, 'hussein-8bar@runnet.sy', 'حسين براغش', '963996140997', 'VZZICO', NULL, 900, 0, 'active', '2026-06-15', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, 'براغش', '0405968677', '1970-07-19', 0, NULL),
(105, 'alihall@runnet.sy', 'علي ياسر الحلاق', '963933256486', 'PWYWEN', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060004834', '1987-01-01', 1500, NULL),
(107, 'sleman.m@gazlan.sy', 'سليمان المصري', '963948871624', 'FSDTYE', NULL, 1500, 0, 'active', '2026-06-25', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060002832', '1990-01-01', 0, NULL),
(108, 'ali.abd@gazlan.sy', 'علي عبد النبي', '963999596055', 'HHGSYQ', NULL, 900, 0, 'active', '2026-06-24', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060010148', '1976-07-29', 0, NULL),
(110, 'adee.lb@gazlan.sy', 'عدي لبيس', '963939406873', 'AFSGSW', NULL, 900, 0, 'active', '2026-07-03', '2M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060004845', '1999-02-01', 9000, NULL),
(112, 'hanaa-8abd@runnet.sy', 'هناء العبد ', '963949324543', 'MJTBUF', NULL, 1500, 0, 'active', '2026-06-30', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '00033106372', '2005-02-22', 0, NULL),
(113, 'fatma@gazlan.sy', 'فاطمة محمود روق', '963987173524', 'HDYJRE', NULL, 900, 0, 'active', '2026-06-30', '2M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '02080065240', '1976-05-01', 9000, NULL),
(114, 'hanan.m@gazlan.sy', 'حنان مكتبي', '963949325944', 'HSYUIK', NULL, 0, 0, 'active', '2026-05-29', '16M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '09010191985', '1978-04-05', 15000, NULL),
(117, 'muh.aeed@gazlan.sy', 'محمد عيد', '963991694227', 'RWTYEP', NULL, 1500, 0, 'active', '2026-07-01', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306000237', '1978-02-03', 0, NULL),
(119, 'kateba.abd@gazlan.sy', 'محمد عبد الغني ', '963930381553', 'BBQWER', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060005849', '1961-03-01', 0, NULL),
(123, 'yahyaa.@gazlan.sy', 'يحيى حمدي الكردي ', '963941396557', 'QPALTY', NULL, 900, 0, 'active', '2026-07-04', '2M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03040033607', '1998-09-13', 0, NULL),
(124, '88888', 'امجد العابدي ', '963966655202', '88888', NULL, 3600, 0, 'active', '2026-07-02', '16M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '6666666666666', '0000-00-00', 0, NULL),
(125, 'alaa.rak@gazlan.sy', 'علاء ركان لبيس', '963981641846', 'FTSHEY', NULL, 900, 0, 'active', '2026-06-08', '2M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060006314', '1983-02-10', 9000, NULL),
(126, 'kefa@gazlan.sy', 'كفاء محمود صوان ', '963938070356', 'FDGTYS', NULL, 900, 0, 'active', '2026-06-13', '2M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060013469', '1972-06-01', 9000, NULL),
(128, 'yahea.f@gazlan.sy', 'يحيى ابراهيم فرح ', '963935631432', 'FDTGFJ', NULL, 1500, 0, 'active', '2026-06-12', '4M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060008130', '1973-08-01', 18000, NULL),
(129, 'wala.f@gazlan.sy', 'ولاء فهد بكرو', '963998638156', 'FDTRYD', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '07160025733', '2000-06-20', 15000, NULL),
(130, 'abdo@gazlan.sy', 'عبدو محمود العايدي', '963932225976', 'FDYHFR', NULL, 1500, 0, 'active', '2026-06-15', '4M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060005647', '1994-01-01', 18000, NULL),
(136, 'muh.kre@gazlan.sy', 'محمد الأمين كريم ', '963936727541', 'GDHFUE', NULL, 1500, 0, 'active', '2026-06-06', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060032106', '2000-01-01', 0, NULL),
(137, 'motasem@gazlan.sy', 'معتصم بالله كريم', '963936727541', 'FDTEOD', NULL, 1500, 0, 'active', '2026-06-01', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '01287374846', '1998-02-02', 0, NULL),
(140, 'amane3@gazlan.sy', 'اماني عمر دياب', '963991139005', 'DFGHYK', NULL, 1800, 0, 'active', '2026-07-02', '6M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03300048105', '1992-02-28', 15000, NULL),
(141, 'abd.na@gazlan.sy', 'عبد الكريم ابراهيم عبد النبي ', '963982356229', 'SFFWEE', NULL, 2100, 0, 'active', '2026-07-01', '8M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '030600010190', '1992-12-02', 21000, NULL),
(142, 'muh.rajab@gazlan.sy', 'محمد خالد رجب ', '963966655202', 'SQRKRO', NULL, 1500, 0, 'active', '2026-06-08', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060006783', '1996-08-06', 0, NULL),
(144, 'waled.ade@gazlan.sy', 'وليد العايدي ', '963935743760', 'SAQWED', NULL, 1500, 0, 'active', '2026-07-04', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008547', '1996-03-05', 0, NULL),
(145, 'gazlan@runnet.sy', 'غزلان نت + رنت', '963966655202', 'KJMCAL', NULL, 3600, 0, 'active', '2026-07-01', '16M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306008786', '1996-02-03', 0, NULL),
(148, 'mutasm@gazlan.sy', 'معتصم بالله كريم', '963956188242', 'DFTGGY', NULL, 1500, 0, 'Active', '2026-06-06', '4M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060036051', '2004-01-05', 15000, NULL),
(149, 'alaa.fa@gazlan.sy', 'علاء الدين فرج', '963958475023', 'DFRTYY', NULL, 1500, 0, 'Active', '2026-06-11', '4M', NULL, NULL, 'admin', '', NULL, 0.00, 0.00, 0.00, NULL, '03060007464', '1993-05-15', 9000, NULL),
(157, 'kaled3@gazlan.sy', 'خالد عزت السيبي ', '963930025682', 'GFJTYH', NULL, 1500, 0, 'active', '2026-06-17', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060006683', '1985-02-18', 0, NULL),
(160, '444', 'حسن برغش ', '963933116415', '444', NULL, 1500, 0, 'active', '2026-06-21', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '0306000594', '1987-01-01', 0, NULL),
(163, 'zak.raj@gazlan.sy', 'زكريا محمد رجب ', '963985798926', 'GHYUYO', NULL, 1500, 0, 'active', '2026-07-01', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060006396', '1975-08-05', 0, NULL),
(164, 'gazlan1@gazlan.sy', 'gazlan1@gazlan.sy', '0966655202', 'KJMCAL', NULL, 1500, 0, 'active', '2026-06-24', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, NULL, NULL, 0, NULL),
(166, 'aldorod@gazlan.sy', ' مدرسة دروب ', '963945179123', 'FGYDHY', NULL, 2100, 0, 'active', '2026-07-02', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060007865', '1999-03-02', 0, NULL),
(177, 'muh.out@gazlan.sy', 'محمد احمد عثمان', '963966655202', 'FDGFHF', NULL, 1500, 0, 'active', '2026-07-02', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008786', '1999-01-01', 0, NULL),
(178, '888888', '888888', '0966655202', '888888', NULL, 2100, 0, 'active', '2026-07-03', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, NULL, NULL, 0, NULL),
(179, 'amar3@gazlan.sy', 'عامر  المصري ', '963966655202', 'GGDFGT', NULL, 2100, 0, 'active', '2026-07-03', '8M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '030600048475', '1987-01-02', 0, NULL),
(180, 'ibrahem2@gazlan.sy', 'ابراهيم قصاص', '963966655202', 'TEYDJ', NULL, 1500, 0, 'active', '2026-07-01', '4M', NULL, NULL, 'admin', NULL, NULL, 0.00, 0.00, 0.00, NULL, '03060008777', '1987-05-04', 0, NULL);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `subscribers`
--
ALTER TABLE `subscribers`
  ADD PRIMARY KEY (`id`),
  ADD KEY `username` (`username`),
  ADD KEY `fullname` (`fullname`),
  ADD KEY `phone` (`phone`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `subscribers`
--
ALTER TABLE `subscribers`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=181;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
