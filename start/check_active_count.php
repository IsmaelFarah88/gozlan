<?php
include_once('config.php');
include_once('routeros_api.class.php'); // تأكد من المسار

$API = new RouterosAPI();
$active_count = 0;

if ($API->connect($router_ip, $router_user, $router_pass)) {
    $p = $API->comm("/interface/pppoe-server/active-print");
    $h = $API->comm("/ip/hotspot/active/print");
    $active_count = (is_array($p) ? count($p) : 0) + (is_array($h) ? count($h) : 0);
    $API->disconnect();
}

echo json_encode(['active_count' => $active_count]);
?>