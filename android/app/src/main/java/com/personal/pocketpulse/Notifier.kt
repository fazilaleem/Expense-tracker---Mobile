package com.personal.pocketpulse

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat

/** Two channels: recorded transactions and budget alerts. */
object Notifier {
    private const val TX = "transactions"
    private const val BUDGET = "budgets"

    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val nm = context.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(
            NotificationChannel(TX, "Recorded transactions", NotificationManager.IMPORTANCE_DEFAULT).apply {
                description = "A new expense or income was recorded"
            })
        nm.createNotificationChannel(
            NotificationChannel(BUDGET, "Budget alerts", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "A budget is almost or fully used"
            })
    }

    fun show(context: Context, id: Int, title: String, body: String, isBudget: Boolean) {
        if (Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        val open = PendingIntent.getActivity(
            context, 0,
            Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val n = NotificationCompat.Builder(context, if (isBudget) BUDGET else TX)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(0xFF059669.toInt())
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(open)
            .setGroup(if (isBudget) BUDGET else TX)
            .setPriority(if (isBudget) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
            .build()
        NotificationManagerCompat.from(context).notify(id, n)
    }
}
