param (
    [string]$Action = "Install"
)

# Ensure running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "❌ الرجاء تشغيل السكربت كمسؤول (Run as Administrator) لتثبيت الخدمة." -ForegroundColor Red
    Exit
}

$TaskName = "GhazlanNetService"

# Resolve path
$WorkDirFullPath = $PSScriptRoot
if (-not $WorkDirFullPath) {
    $WorkDirFullPath = Get-Location
}
# Navigate up to the parent directory if script is in scripts/
if ($WorkDirFullPath.EndsWith("scripts")) {
    $WorkDirFullPath = Split-Path $WorkDirFullPath
}

if ($Action -eq "Install") {
    Write-Host "🔄 جاري إعداد خدمة غزلان نت للتشغيل التلقائي..." -ForegroundColor Cyan
    
    # Locate Node and npm
    $NodeCmd = Get-Command node -ErrorAction SilentlyContinue
    $NpmCmd = Get-Command npm -ErrorAction SilentlyContinue
    
    $NodeDir = ""
    if ($NodeCmd) {
        $NodeDir = Split-Path $NodeCmd.Source
    }
    
    # Create start-service.bat
    $StartBatchPath = "$WorkDirFullPath\start-service.bat"
    $BatchContent = "@echo off`r`ncd /d `"$WorkDirFullPath`"`r`n"
    if ($NodeDir) {
        $BatchContent += "set PATH=%PATH%;$NodeDir`r`n"
    }
    $BatchContent += "npm run start`r`n"
    
    $BatchContent | Out-File -FilePath $StartBatchPath -Encoding ascii -Force
    Write-Host "✔ تم إنشاء ملف تشغيل الخدمة: $StartBatchPath" -ForegroundColor Green

    # Define action (run the batch file hidden)
    $action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument "/c start-service.bat" -WorkingDirectory $WorkDirFullPath
    
    # Define trigger (at system startup)
    $trigger = New-ScheduledTaskTrigger -AtStartup
    
    # Define principal (run as SYSTEM to be invisible and start on boot)
    $principal = New-ScheduledTaskPrincipal -UserId "NT AUTHORITY\SYSTEM" -LogonType ServiceAccount -RunLevel Highest

    # Settings (allow run on battery power and set execution limit to unlimited/indefinite)
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero)
    
    # Register task
    Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Principal $principal -Settings $settings -Force
    
    # Start task now
    Start-ScheduledTask -TaskName $TaskName
    
    Write-Host "🎉 تم تثبيت وتشغيل الخدمة بنجاح! ستعمل في الخلفية تلقائياً عند تشغيل اللابتوب." -ForegroundColor Green
    Write-Host "🌐 يمكنك الوصول للموقع الآن عبر المتصفح." -ForegroundColor Green
}
elseif ($Action -eq "Restart") {
    Write-Host "🔄 جاري إعادة تشغيل الخدمة..." -ForegroundColor Cyan
    
    # Stop the scheduled task if running
    if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
        Write-Host "🔄 جاري إيقاف الخدمة الحالية..." -ForegroundColor Cyan
        Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
    }
    
    # Clean up network ports on 3000
    Write-Host "🧹 تنظيف منفذ الشبكة (Port 3000)..." -ForegroundColor Cyan
    $processes = Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -Unique
    foreach ($p in $processes) {
        Write-Host "❌ إيقاف عملية المعالجة المعلقة PID: $p" -ForegroundColor Yellow
        Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
    }
    
    Start-Sleep -Seconds 1
    
    # Start task again
    if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
        Write-Host "🚀 جاري تشغيل الخدمة مجدداً..." -ForegroundColor Cyan
        Start-ScheduledTask -TaskName $TaskName
        Write-Host "🎉 تم إعادة تشغيل خدمة غزلان نت بنجاح!" -ForegroundColor Green
    } else {
        Write-Host "❌ الخدمة غير مثبتة مسبقاً. يرجى تشغيل setup.bat لتثبيتها." -ForegroundColor Red
    }
}
elseif ($Action -eq "Uninstall") {
    Write-Host "🔄 جاري إزالة خدمة غزلان نت..." -ForegroundColor Cyan
    
    # Stop and unregister
    if (Get-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue) {
        Stop-ScheduledTask -TaskName $TaskName -ErrorAction SilentlyContinue
        Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false
        Write-Host "✔ تم إيقاف وإزالة الخدمة من المهام المجدولة." -ForegroundColor Green
    } else {
        Write-Host "ℹ️ الخدمة غير مثبتة مسبقاً." -ForegroundColor Yellow
    }
    
    # Clean start-service.bat
    $StartBatchPath = "$WorkDirFullPath\start-service.bat"
    if (Test-Path $StartBatchPath) {
        Remove-Item $StartBatchPath -Force
        Write-Host "✔ تم حذف ملف التشغيل المؤقت." -ForegroundColor Green
    }
    
    Write-Host "🎉 تم إزالة الخدمة بالكامل." -ForegroundColor Green
}
