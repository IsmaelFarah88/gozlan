<?php
session_start();
include 'config.php';

// التحقق من بيانات الدخول الجديدة
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $username = mysqli_real_escape_string($conn, $_POST['username']);
    $password = mysqli_real_escape_string($conn, $_POST['password']);

    // البيانات الجديدة: amjad | 0966655202
    if ($username == "amjad" && $password == "0966655202") {
        $_SESSION['admin'] = $username;
        header("Location: dashboard.php");
        exit();
    } else {
        $error = "خطأ في اسم المستخدم أو كلمة المرور!";
    }
}
?>
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>دخول المدير | غزلان نت</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&display=swap');

        body {
            background: #000;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
            font-family: 'Cairo', sans-serif;
        }

        .login-card {
            background: linear-gradient(145deg, #111, #050505);
            width: 350px;
            padding: 40px;
            border-radius: 25px;
            border: 1px solid #222;
            text-align: center;
            position: relative;
            box-shadow: 0 20px 50px rgba(0,0,0,0.8);
        }

        /* خطوط التوهج الذهبي الجانبية */
        .login-card::before, .login-card::after {
            content: "";
            position: absolute;
            top: 25%; height: 50%; width: 2px;
            background: #d4af37;
            box-shadow: 0 0 15px #d4af37;
        }
        .login-card::before { left: 0; }
        .login-card::after { right: 0; }

        .brand-logo {
            font-size: 50px;
            color: #d4af37;
            margin-bottom: 10px;
            filter: drop-shadow(0 0 8px rgba(212, 175, 55, 0.5));
        }

        .brand-title {
            font-size: 30px;
            font-weight: 900;
            margin-bottom: 30px;
            background: linear-gradient(to bottom, #fceabb 0%, #d4af37 50%, #b38b1b 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        input {
            width: 100%;
            padding: 15px;
            background: #1a1a1a;
            border: 1px solid #333;
            border-radius: 12px;
            color: #fff;
            margin-bottom: 20px;
            box-sizing: border-box;
            outline: none;
            text-align: center;
            font-family: 'Cairo';
        }

        input:focus { border-color: #d4af37; }

        .btn-login {
            width: 100%;
            padding: 15px;
            background: linear-gradient(90deg, #b38b1b, #d4af37, #b38b1b);
            border: none;
            border-radius: 12px;
            color: #000;
            font-weight: 900;
            font-size: 18px;
            cursor: pointer;
            transition: 0.3s;
        }

        .btn-login:hover { transform: scale(1.02); box-shadow: 0 0 20px rgba(212, 175, 55, 0.4); }

        .error { color: #ff4d4d; font-size: 14px; margin-bottom: 15px; }
    </style>
</head>
<body>

<div class="login-card">
    <div class="brand-logo"><i class="fas fa-crown"></i></div>
    <div class="brand-title">غزلان نت</div>
    
    <?php if(isset($error)) echo "<div class='error'>$error</div>"; ?>

    <form method="POST">
        <input type="text" name="username" placeholder="اسم المستخدم" required>
        <input type="password" name="password" placeholder="كلمة المرور" required>
        <button type="submit" class="btn-login">دخول النظام</button>
    </form>
</div>

</body>
</html>