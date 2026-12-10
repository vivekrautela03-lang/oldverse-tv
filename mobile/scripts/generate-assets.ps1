param(
  [string]$SourceIcon = "frontend\public\assets\tov-monogram-white.png",
  [string]$SourceWordmark = "frontend\public\assets\theoldverse-brand-logo-white-hd.png"
)

Add-Type -AssemblyName System.Drawing

function New-CenteredCanvasImage {
  param(
    [string]$LogoPath,
    [string]$OutPath,
    [int]$Width,
    [int]$Height,
    [double]$LogoScale = 0.62,
    [string]$BgHex = "#08080A"
  )

  $dir = Split-Path -Parent $OutPath
  if (-not (Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }

  $bmp = New-Object System.Drawing.Bitmap($Width, $Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality

  $bgColor = [System.Drawing.ColorTranslator]::FromHtml($BgHex)
  $g.Clear($bgColor)

  # Subtle Oldverse crimson ambient radial glow in center
  $glowSize = [int]([Math]::Min($Width, $Height) * 0.9)
  $glowRect = New-Object System.Drawing.Rectangle(
    [int](($Width - $glowSize) / 2),
    [int](($Height - $glowSize) / 2),
    $glowSize,
    $glowSize
  )
  $path = New-Object System.Drawing.Drawing2D.GraphicsPath
  $path.AddEllipse($glowRect)
  $pgb = New-Object System.Drawing.Drawing2D.PathGradientBrush($path)
  $pgb.CenterColor = [System.Drawing.Color]::FromArgb(46, 229, 9, 20)
  $pgb.SurroundColors = @([System.Drawing.Color]::FromArgb(0, 8, 8, 10))
  $g.FillRectangle($pgb, $glowRect)
  $pgb.Dispose()
  $path.Dispose()

  $src = [System.Drawing.Image]::FromFile((Resolve-Path $LogoPath).Path)
  $maxW = $Width * $LogoScale
  $maxH = $Height * $LogoScale
  $ratio = [Math]::Min($maxW / $src.Width, $maxH / $src.Height)
  $drawW = [int]($src.Width * $ratio)
  $drawH = [int]($src.Height * $ratio)
  $x = [int](($Width - $drawW) / 2)
  $y = [int](($Height - $drawH) / 2)

  $g.DrawImage($src, $x, $y, $drawW, $drawH)

  $src.Dispose()
  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

function New-TransparentForegroundIcon {
  param(
    [string]$LogoPath,
    [string]$OutPath,
    [int]$Size,
    [double]$LogoScale = 0.56
  )

  $dir = Split-Path -Parent $OutPath
  if (-not (Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }

  $bmp = New-Object System.Drawing.Bitmap($Size, $Size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.Clear([System.Drawing.Color]::Transparent)

  $src = [System.Drawing.Image]::FromFile((Resolve-Path $LogoPath).Path)
  $maxDim = $Size * $LogoScale
  $ratio = [Math]::Min($maxDim / $src.Width, $maxDim / $src.Height)
  $drawW = [int]($src.Width * $ratio)
  $drawH = [int]($src.Height * $ratio)
  $x = [int](($Size - $drawW) / 2)
  $y = [int](($Size - $drawH) / 2)

  $g.DrawImage($src, $x, $y, $drawW, $drawH)

  $src.Dispose()
  $g.Dispose()
  $bmp.Save($OutPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

Write-Output "[Assets] Generating PWA & Install icons in frontend/public/icons/..."
New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "frontend\public\icons\icon-192.png" -Width 192 -Height 192 -LogoScale 0.64
New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "frontend\public\icons\icon-512.png" -Width 512 -Height 512 -LogoScale 0.64
New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "frontend\public\icons\icon-maskable-512.png" -Width 512 -Height 512 -LogoScale 0.54
New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "frontend\public\icons\apple-touch-icon.png" -Width 180 -Height 180 -LogoScale 0.64

if (Test-Path "mobile\android\app\src\main\res") {
  Write-Output "[Assets] Generating Android adaptive icons & splash screens..."
  $densities = @{
    "mipmap-mdpi"    = @{ icon = 48;  fg = 108 }
    "mipmap-hdpi"    = @{ icon = 72;  fg = 162 }
    "mipmap-xhdpi"   = @{ icon = 96;  fg = 216 }
    "mipmap-xxhdpi"  = @{ icon = 144; fg = 324 }
    "mipmap-xxxhdpi" = @{ icon = 192; fg = 432 }
  }
  foreach ($d in $densities.Keys) {
    $base = "mobile\android\app\src\main\res\$d"
    New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "$base\ic_launcher.png" -Width $densities[$d].icon -Height $densities[$d].icon -LogoScale 0.64
    New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "$base\ic_launcher_round.png" -Width $densities[$d].icon -Height $densities[$d].icon -LogoScale 0.64
    New-TransparentForegroundIcon -LogoPath $SourceIcon -OutPath "$base\ic_launcher_foreground.png" -Size $densities[$d].fg -LogoScale 0.54
  }

  # Splash screens (portrait, landscape, default)
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\android\app\src\main\res\drawable\splash.png" -Width 1080 -Height 1920 -LogoScale 0.56
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\android\app\src\main\res\drawable-port-xxxhdpi\splash.png" -Width 1280 -Height 1920 -LogoScale 0.56
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\android\app\src\main\res\drawable-land-xxxhdpi\splash.png" -Width 1920 -Height 1280 -LogoScale 0.44
}

if (Test-Path "mobile\ios\App\App\Assets.xcassets") {
  Write-Output "[Assets] Generating iOS AppIcon (1024x1024) & Launch Splash..."
  New-CenteredCanvasImage -LogoPath $SourceIcon -OutPath "mobile\ios\App\App\Assets.xcassets\AppIcon.appiconset\AppIcon-512@2x.png" -Width 1024 -Height 1024 -LogoScale 0.64
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\ios\App\App\Assets.xcassets\Splash.imageset\splash-2732x2732.png" -Width 2732 -Height 2732 -LogoScale 0.48
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\ios\App\App\Assets.xcassets\Splash.imageset\splash-2732x2732-1.png" -Width 2732 -Height 2732 -LogoScale 0.48
  New-CenteredCanvasImage -LogoPath $SourceWordmark -OutPath "mobile\ios\App\App\Assets.xcassets\Splash.imageset\splash-2732x2732-2.png" -Width 2732 -Height 2732 -LogoScale 0.48
}

Write-Output "[Assets] All PWA, Android, and iOS icons & splash assets generated cleanly!"
