package br.com.inovarsistemas.kiosk

import android.app.admin.DeviceAdminReceiver

/** Só existe para o Android aceitar o app como dono do dispositivo (dpm set-device-owner). */
class KioskAdminReceiver : DeviceAdminReceiver()
