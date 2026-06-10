package net.ghazlan.app.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

// Premium Gradients
val PremiumBackgroundBrush = Brush.verticalGradient(
    colors = listOf(
        Color(0xFF090D1A), // Deep Slate Navy
        Color(0xFF04060C), // Pitch Black Dark Slate
        Color(0xFF020306)  // Pure Obsidian
    )
)

val PremiumGoldBrush = Brush.horizontalGradient(
    colors = listOf(
        Color(0xFFF9D976), // Vibrant Gold
        Color(0xFFE9B646), // Classic Gold
        Color(0xFFD4AF37)  // Deep Metallic Gold
    )
)

val PremiumPurpleBrush = Brush.horizontalGradient(
    colors = listOf(
        Color(0xFF9C4F97), // Bright Purple
        Color(0xFF7B3376), // Medium Royal Purple
        Color(0xFF5F255B)  // Deep Plum
    )
)

val GlassBorderBrush = Brush.linearGradient(
    colors = listOf(
        Color.White.copy(alpha = 0.12f),
        Color.White.copy(alpha = 0.02f)
    )
)

val GlassBackground = Color(0xFF111827).copy(alpha = 0.65f) // Transparent Slate for glassmorphism

// Reusable modifiers for a premium look
fun Modifier.premiumCard(): Modifier = this
    .shadow(
        elevation = 8.dp,
        shape = RoundedCornerShape(20.dp),
        ambientColor = Color.Black.copy(alpha = 0.5f),
        spotColor = Color.Black.copy(alpha = 0.7f)
    )
    .background(GlassBackground, RoundedCornerShape(20.dp))
    .border(1.dp, GlassBorderBrush, RoundedCornerShape(20.dp))
    .clip(RoundedCornerShape(20.dp))

fun Modifier.premiumGlowCard(glowColor: Color = Gold.copy(alpha = 0.15f)): Modifier = this
    .shadow(
        elevation = 12.dp,
        shape = RoundedCornerShape(20.dp),
        ambientColor = glowColor,
        spotColor = glowColor
    )
    .background(GlassBackground, RoundedCornerShape(20.dp))
    .border(1.dp, GlassBorderBrush, RoundedCornerShape(20.dp))
    .clip(RoundedCornerShape(20.dp))

fun Modifier.premiumButton(): Modifier = this
    .shadow(
        elevation = 4.dp,
        shape = RoundedCornerShape(14.dp)
    )
    .background(PremiumGoldBrush, RoundedCornerShape(14.dp))
    .clip(RoundedCornerShape(14.dp))

fun Modifier.premiumOutlineField(): Modifier = this
    .background(Color(0xFF080C14).copy(alpha = 0.5f), RoundedCornerShape(14.dp))
    .border(1.dp, Color.White.copy(alpha = 0.1f), RoundedCornerShape(14.dp))
    .clip(RoundedCornerShape(14.dp))
