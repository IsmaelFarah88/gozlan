package net.ghazlan.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Gold = Color(0xFFD4AF37)
val GoldDark = Color(0xFFB38B1B)
val Purple = Color(0xFF6F396F)
val DarkBackground = Color(0xFF030712)
val CardBackground = Color(0xFF111827)
val GrayBorder = Color(0xFF374151)
val TextGray = Color(0xFF9CA3AF)

private val DarkColorScheme = darkColorScheme(
    primary = Gold,
    secondary = Purple,
    tertiary = GoldDark,
    background = DarkBackground,
    surface = CardBackground,
    onPrimary = Color.Black,
    onSecondary = Color.White,
    onBackground = Color.White,
    onSurface = Color.White,
    error = Color(0xFFEF4444)
)

private val LightColorScheme = lightColorScheme(
    primary = Gold,
    secondary = Purple,
    tertiary = GoldDark,
    background = Color(0xFFF9FAFB),
    surface = Color.White,
    onPrimary = Color.Black,
    onSecondary = Color.White,
    onBackground = Color(0xFF111827),
    onSurface = Color(0xFF111827),
    error = Color(0xFFEF4444)
)

@Composable
fun GhazlanNetTheme(
    darkTheme: Boolean = true, // Force Dark theme for premium look
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
