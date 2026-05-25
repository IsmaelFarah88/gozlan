<?php
include 'config.php';

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $fullname       = mysqli_real_escape_string($conn, $_POST['fullname']);
    $national_id    = mysqli_real_escape_string($conn, $_POST['national_id']);
    $birth_date     = mysqli_real_escape_string($conn, $_POST['birth_date']);
    $phone          = mysqli_real_escape_string($conn, $_POST['phone']);
    $username       = mysqli_real_escape_string($conn, $_POST['username']);
    $password       = mysqli_real_escape_string($conn, $_POST['password']);
    $plan_name      = mysqli_real_escape_string($conn, $_POST['plan_name']);
    $remaining_debt = mysqli_real_escape_string($conn, $_POST['remaining_debt']);
    $expiry_date    = mysqli_real_escape_string($conn, $_POST['expiry_date']);

    $sql = "INSERT INTO subscribers (fullname, national_id, birth_date, phone, username, password, plan_name, remaining_debt, expiry_date) 
            VALUES ('$fullname', '$national_id', '$birth_date', '$phone', '$username', '$password', '$plan_name', '$remaining_debt', '$expiry_date')";

    if (mysqli_query($conn, $sql)) {
        header("Location: manage_subscribers.php?msg=added");
        exit();
    } else {
        echo "خطأ في الإضافة: " . mysqli_error($conn);
    }
}
?>