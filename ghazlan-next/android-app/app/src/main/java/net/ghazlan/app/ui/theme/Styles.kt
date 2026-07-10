package net.ghazlan.app.ui.theme

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.material3.*
import androidx.compose.runtime.*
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
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.ui.composed
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.TextStyle
import net.ghazlan.app.utils.toLocaleString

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

// Shimmer Modifier for skeleton layouts
fun Modifier.shimmer(): Modifier = composed {
    val transition = rememberInfiniteTransition(label = "shimmer")
    val translateAnim by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1200f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 1500, easing = LinearEasing),
            repeatMode = RepeatMode.Restart
        ),
        label = "shimmerTranslate"
    )

    val shimmerColors = listOf(
        Color.White.copy(alpha = 0.03f),
        Color.White.copy(alpha = 0.16f),
        Color.White.copy(alpha = 0.03f)
    )

    this.background(
        brush = Brush.linearGradient(
            colors = shimmerColors,
            start = Offset(x = translateAnim - 300f, y = translateAnim - 300f),
            end = Offset(x = translateAnim + 300f, y = translateAnim + 300f)
        )
    )
}

// Animated rolling counter text component
@Composable
fun AnimatedCounterText(
    targetValue: Int,
    modifier: Modifier = Modifier,
    style: TextStyle = LocalTextStyle.current,
    color: Color = Color.Unspecified,
    suffix: String = ""
) {
    var count by remember { mutableStateOf(0) }
    val animatedCount by animateIntAsState(
        targetValue = count,
        animationSpec = tween(durationMillis = 1500, easing = FastOutSlowInEasing),
        label = "counter"
    )

    LaunchedEffect(targetValue) {
        count = targetValue
    }

    Text(
        text = "${animatedCount.toLocaleString()}$suffix",
        modifier = modifier,
        style = style,
        color = color
    )
}

// Custom circular gradient gauge for remaining days
@Composable
fun CircularExpiryGauge(daysRemaining: Int, modifier: Modifier = Modifier) {
    val maxDays = 30f
    val percentage = (daysRemaining.toFloat() / maxDays).coerceIn(0f, 1f)
    val sweepAngle = percentage * 360f

    val color = when {
        daysRemaining > 10 -> Color(0xFF10B981) // Emerald Green
        daysRemaining > 3 -> Color(0xFFF59E0B)  // Amber/Gold
        else -> Color(0xFFEF4444)              // Red
    }

    val animatedSweep by animateFloatAsState(
        targetValue = sweepAngle,
        animationSpec = tween(durationMillis = 1500, easing = FastOutSlowInEasing),
        label = "gaugeSweep"
    )

    Box(
        modifier = modifier.size(160.dp),
        contentAlignment = Alignment.Center
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            // Draw background track
            drawArc(
                color = Color.White.copy(alpha = 0.05f),
                startAngle = -90f,
                sweepAngle = 360f,
                useCenter = false,
                style = Stroke(width = 10.dp.toPx(), cap = StrokeCap.Round)
            )

            // Draw glowing track
            drawArc(
                brush = Brush.sweepGradient(
                    listOf(color.copy(alpha = 0.3f), color, color.copy(alpha = 0.3f))
                ),
                startAngle = -90f,
                sweepAngle = animatedSweep,
                useCenter = false,
                style = Stroke(width = 10.dp.toPx(), cap = StrokeCap.Round)
            )
        }

        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            if (daysRemaining > 0) {
                var daysCount by remember { mutableStateOf(0) }
                val animatedDays by animateIntAsState(
                    targetValue = daysCount,
                    animationSpec = tween(durationMillis = 1500, easing = FastOutSlowInEasing),
                    label = "daysCounter"
                )
                LaunchedEffect(daysRemaining) {
                    daysCount = daysRemaining
                }
                
                Text(
                    text = "$animatedDays",
                    color = Color.White,
                    fontSize = 32.sp,
                    fontWeight = FontWeight.Black
                )
                Text(
                    text = "يوم متبقي",
                    color = TextGray,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
            } else {
                Text(
                    text = "⚠️",
                    fontSize = 28.sp
                )
                Text(
                    text = "منتهي الصلاحية",
                    color = Color(0xFFEF4444),
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }
    }
}
