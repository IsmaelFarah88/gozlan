<?php
include 'config.php';
if (isset($_GET['id'])) {
    $id = intval($_GET['id']);
    $today = date('Y-m-d');
    mysqli_query($conn, "UPDATE subscribers SET last_notified = '$today' WHERE id = $id");
}
?>