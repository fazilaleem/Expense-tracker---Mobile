package com.personal.pocketpulse

import android.content.Context
import androidx.work.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.util.concurrent.TimeUnit

/**
 * Asks the Apps Script backend for alerts newer than the last one seen
 * (new transactions + budget alerts) and shows them as notifications.
 */
class PollWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {

    override suspend fun doWork(): Result = withContext(Dispatchers.IO) {
        val prefs = Prefs(applicationContext)
        val base = prefs.baseUrl ?: return@withContext Result.success()
        val key = prefs.key ?: return@withContext Result.success()
        val first = prefs.lastAlertTime == 0L
        try {
            val url = "$base?action=since&k=${URLEncoder.encode(key, "UTF-8")}&t=${prefs.lastAlertTime}"
            val json = JSONObject(fetch(url))
            val alerts = json.optJSONArray("alerts")
            if (alerts != null && !first) {
                for (i in 0 until alerts.length()) {
                    val a = alerts.getJSONObject(i)
                    Notifier.show(
                        applicationContext,
                        a.optString("id").hashCode(),
                        a.optString("title"),
                        a.optString("body"),
                        a.optString("kind") == "budget"
                    )
                }
            }
            // On the very first run just remember "now", so old history doesn't flood the tray.
            prefs.lastAlertTime = json.optLong("now", System.currentTimeMillis())
            Result.success()
        } catch (e: Exception) {
            Result.retry()
        }
    }

    private fun fetch(url: String): String {
        var target = URL(url)
        repeat(5) {   // Apps Script answers with a redirect to googleusercontent.com
            val c = target.openConnection() as HttpURLConnection
            c.instanceFollowRedirects = false
            c.connectTimeout = 20_000
            c.readTimeout = 30_000
            val code = c.responseCode
            if (code in 300..399) {
                target = URL(target, c.getHeaderField("Location"))
                c.disconnect()
            } else {
                return c.inputStream.bufferedReader().use { it.readText() }.also { c.disconnect() }
            }
        }
        error("Too many redirects")
    }

    companion object {
        private const val PERIODIC = "pocketpulse-poll"

        /** Every 15 minutes (Android's minimum) while online, plus once right now. */
        fun schedule(context: Context) {
            val online = Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build()
            val wm = WorkManager.getInstance(context)
            wm.enqueueUniquePeriodicWork(
                PERIODIC, ExistingPeriodicWorkPolicy.KEEP,
                PeriodicWorkRequestBuilder<PollWorker>(15, TimeUnit.MINUTES).setConstraints(online).build()
            )
            wm.enqueueUniqueWork(
                "pocketpulse-now", ExistingWorkPolicy.REPLACE,
                OneTimeWorkRequestBuilder<PollWorker>().setConstraints(online).build()
            )
        }
    }
}
