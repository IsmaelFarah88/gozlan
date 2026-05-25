<?php
require('routeros_api.class.php');
$API = new RouterosAPI();
$online_users = [];

// بياناتك: 192.168.1.30 | admin | 123456
if ($API->connect('192.168.1.30', 'admin', '123456')) {
    $active = $API->comm("/ip/hotspot/active/print");
    foreach ($active as $u) { $online_users[] = $u['user']; }
    
    $pppoe = $API->comm("/interface/pppoe-server/active/print");
    foreach ($pppoe as $u) { $online_users[] = $u['user']; }
    
    $API->disconnect();
}
echo json_encode($online_users);