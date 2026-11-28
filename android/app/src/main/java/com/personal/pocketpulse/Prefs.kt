package com.personal.pocketpulse

import android.content.Context
import android.net.Uri

/** Stores the web app link (…/exec?k=KEY) and the last alert time seen. */
class Prefs(context: Context) {
    private val sp = context.getSharedPreferences("pocketpulse", Context.MODE_PRIVATE)

    var link: String?
        get() = sp.getString("link", null)
        set(v) = sp.edit().putString("link", v).apply()

    var lastAlertTime: Long
        get() = sp.getLong("lastAlert", 0L)
        set(v) = sp.edit().putLong("lastAlert", v).apply()

    /** "https://script.google.com/macros/s/…/exec" without the query. */
    val baseUrl: String?
        get() = link?.let { Uri.parse(it).buildUpon().clearQuery().build().toString() }

    val key: String?
        get() = link?.let { Uri.parse(it).getQueryParameter("k") }

    companion object {
        /** Accepts the link the user pastes; returns a cleaned link or null if it doesn't look right. */
        fun normalise(raw: String): String? {
            val text = raw.trim()
            val match = Regex("""https://script\.google\.com/\S+/exec\S*""").find(text) ?: return null
            val uri = Uri.parse(match.value.trimEnd('.', ',', ')'))
            val k = uri.getQueryParameter("k") ?: return null
            if (k.isBlank()) return null
            return uri.buildUpon().clearQuery().appendQueryParameter("k", k).build().toString()
        }
    }
}
