<?php
include_once('config.php');

if (isset($_GET['id'])) {
    $id = mysqli_real_escape_string($conn, $_GET['id']);
    $res = mysqli_query($conn, "SELECT username FROM subscribers WHERE id = '$id'");
    $user = mysqli_fetch_assoc($res);

    if ($user) {
        $username = $user['username'];
        $new_expiry = date('Y-m-d', strtotime('+1 day'));
        
        // تحديث التاريخ في القاعدة
        mysqli_query($conn, "UPDATE subscribers SET expiry_date = '$new_expiry' WHERE id = '$id'");

        // تفعيل في الميكروتك
        if ($API->connect($router_ip, $router_user, $router_pass)) {
            $m_user = $API->comm("/ppp/secret/print", array("?name" => $username));
            if (!empty($m_user)) {
                $API->comm("/ppp/secret/enable", array(".id" => $m_user[0]['.id']));
                // فصله ليأخذ الصلاحية الجديدة
                $active = $API->comm("/ppp/active/print", array("?name" => $username));
                if (!empty($active)) { $API->comm("/ppp/active/remove", array(".id" => $active[0]['.id'])); }
            }
            $API->disconnect();
        }
    }
}
header("Location: index.php");
exit;