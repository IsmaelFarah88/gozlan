package net.ghazlan.app.utils

// Helper to format currency numbers
fun Int.toLocaleString(): String {
    return this.toString().reversed().chunked(3).joinToString(",").reversed()
}

// Helper to format bytes
fun formatBytes(bytes: Long?): String {
    if (bytes == null || bytes == 0L) return "0 جيجابايت"
    val k = 1024L
    val sizes = arrayOf("بايت", "كيلوبايت", "ميجابايت", "جيجابايت", "تيرابايت")
    val i = Math.floor(Math.log(bytes.toDouble()) / Math.log(k.toDouble())).toInt()
    val value = bytes.toDouble() / Math.pow(k.toDouble(), i.toDouble())
    return String.format(java.util.Locale.US, "%.2f %s", value, sizes.getOrNull(i) ?: "بايت")
}

