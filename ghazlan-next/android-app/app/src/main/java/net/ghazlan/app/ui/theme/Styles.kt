package net.ghazlan.app.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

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
        Color.White.copy(alpha = 0.22f),       // Glossy highlight
        Color(0xFFD4AF37).copy(alpha = 0.12f),  // Gold sheen reflection
        Color.White.copy(alpha = 0.02f),
        Color(0xFF9C4F97).copy(alpha = 0.08f)   // Purple sheen reflection
    )
)

val GlassBackgroundBrush = Brush.verticalGradient(
    colors = listOf(
        Color(0xFF1F2937).copy(alpha = 0.40f), // Lighter, glassier top
        Color(0xFF0B0F19).copy(alpha = 0.65f)  // Darker bottom for contrast
    )
)

val GlassBackground = Color(0xFF111827).copy(alpha = 0.50f) // Transparent Slate for glassmorphism

// Reusable modifiers for a premium look
fun Modifier.liquidGlassBackground(): Modifier = this.drawBehind {
    // 1. Draw the base vertical gradient background
    drawRect(brush = PremiumBackgroundBrush)

    // 2. Draw glowing gold/yellow blob in top-left
    val goldBlobBrush = Brush.radialGradient(
        colors = listOf(
            Color(0xFFF9D976).copy(alpha = 0.10f),
            Color(0xFFE9B646).copy(alpha = 0.04f),
            Color.Transparent
        ),
        center = Offset(x = 0f, y = 0f),
        radius = size.width * 0.6f
    )
    drawCircle(
        brush = goldBlobBrush,
        center = Offset(x = 0f, y = 0f),
        radius = size.width * 0.6f
    )

    // 3. Draw glowing purple/pink blob in middle-right
    val purpleBlobBrush = Brush.radialGradient(
        colors = listOf(
            Color(0xFF9C4F97).copy(alpha = 0.10f),
            Color(0xFF7B3376).copy(alpha = 0.03f),
            Color.Transparent
        ),
        center = Offset(x = size.width, y = size.height * 0.4f),
        radius = size.width * 0.7f
    )
    drawCircle(
        brush = purpleBlobBrush,
        center = Offset(x = size.width, y = size.height * 0.4f),
        radius = size.width * 0.7f
    )

    // 4. Draw glowing gold/bronze blob in bottom-left
    val bronzeBlobBrush = Brush.radialGradient(
        colors = listOf(
            Color(0xFFD4AF37).copy(alpha = 0.08f),
            Color.Transparent
        ),
        center = Offset(x = 0f, y = size.height),
        radius = size.width * 0.5f
    )
    drawCircle(
        brush = bronzeBlobBrush,
        center = Offset(x = 0f, y = size.height),
        radius = size.width * 0.5f
    )
}

fun Modifier.premiumCard(): Modifier = this
    .shadow(
        elevation = 10.dp,
        shape = RoundedCornerShape(24.dp),
        ambientColor = Color.Black.copy(alpha = 0.6f),
        spotColor = Color.Black.copy(alpha = 0.8f)
    )
    .background(GlassBackgroundBrush, RoundedCornerShape(24.dp))
    .border(1.dp, GlassBorderBrush, RoundedCornerShape(24.dp))
    .clip(RoundedCornerShape(24.dp))

fun Modifier.premiumGlowCard(glowColor: Color = Gold.copy(alpha = 0.2f)): Modifier = this
    .shadow(
        elevation = 16.dp,
        shape = RoundedCornerShape(24.dp),
        ambientColor = glowColor,
        spotColor = glowColor
    )
    .background(GlassBackgroundBrush, RoundedCornerShape(24.dp))
    .border(1.5.dp, GlassBorderBrush, RoundedCornerShape(24.dp))
    .clip(RoundedCornerShape(24.dp))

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

// Custom Premium Composable Button
@Composable
fun PremiumButton(
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable RowScope.() -> Unit
) {
    Button(
        onClick = onClick,
        enabled = enabled,
        colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
        contentPadding = PaddingValues(),
        shape = RoundedCornerShape(14.dp),
        modifier = modifier
            .shadow(
                elevation = 6.dp,
                shape = RoundedCornerShape(14.dp),
                ambientColor = Gold.copy(alpha = 0.3f),
                spotColor = Gold.copy(alpha = 0.5f)
            )
            .background(
                if (enabled) PremiumGoldBrush else Brush.horizontalGradient(
                    colors = listOf(Color.Gray.copy(alpha = 0.3f), Color.Gray.copy(alpha = 0.3f))
                ),
                RoundedCornerShape(14.dp)
            )
            .clip(RoundedCornerShape(14.dp))
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 16.dp),
            horizontalArrangement = Arrangement.Center,
            verticalAlignment = Alignment.CenterVertically
        ) {
            content()
        }
    }
}

// Custom Premium Composable TextField
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PremiumTextField(
    value: String,
    onValueChange: (String) -> Unit,
    label: String,
    placeholder: String = "",
    singleLine: Boolean = true,
    visualTransformation: VisualTransformation = VisualTransformation.None,
    keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
    keyboardActions: KeyboardActions = KeyboardActions.Default,
    trailingIcon: @Composable (() -> Unit)? = null,
    enabled: Boolean = true,
    minLines: Int = 1,
    modifier: Modifier = Modifier
) {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(text = label, color = TextGray) },
        placeholder = if (placeholder.isNotEmpty()) { { Text(text = placeholder, color = TextGray.copy(alpha = 0.6f)) } } else null,
        singleLine = singleLine,
        visualTransformation = visualTransformation,
        keyboardOptions = keyboardOptions,
        keyboardActions = keyboardActions,
        trailingIcon = trailingIcon,
        enabled = enabled,
        minLines = minLines,
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = Gold,
            unfocusedBorderColor = Color.White.copy(alpha = 0.1f),
            disabledBorderColor = Color.White.copy(alpha = 0.05f),
            focusedContainerColor = Color(0xFF0F172A).copy(alpha = 0.3f),
            unfocusedContainerColor = Color(0xFF0F172A).copy(alpha = 0.15f),
            disabledContainerColor = Color.Transparent,
            focusedTextColor = Color.White,
            unfocusedTextColor = Color.White,
            disabledTextColor = Color.Gray
        ),
        shape = RoundedCornerShape(14.dp),
        modifier = modifier
    )
}

// Custom Glass Segmented Tab Selector
@Composable
fun GlassSegmentedTabRow(
    selectedTabIndex: Int,
    tabs: List<String>,
    onTabSelected: (Int) -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp)
            .background(Color(0xFF1E293B).copy(alpha = 0.3f), RoundedCornerShape(16.dp))
            .border(1.dp, Color.White.copy(alpha = 0.05f), RoundedCornerShape(16.dp))
            .padding(4.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(4.dp)
        ) {
            tabs.forEachIndexed { index, title ->
                val isSelected = selectedTabIndex == index
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(42.dp)
                        .background(
                            if (isSelected) Gold.copy(alpha = 0.15f) else Color.Transparent,
                            RoundedCornerShape(12.dp)
                        )
                        .border(
                            width = 1.dp,
                            color = if (isSelected) Gold.copy(alpha = 0.4f) else Color.Transparent,
                            shape = RoundedCornerShape(12.dp)
                        )
                        .clickable { onTabSelected(index) },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = title,
                        color = if (isSelected) Gold else Color.White.copy(alpha = 0.7f),
                        fontWeight = FontWeight.Bold,
                        fontSize = 12.sp
                    )
                }
            }
        }
    }
}
