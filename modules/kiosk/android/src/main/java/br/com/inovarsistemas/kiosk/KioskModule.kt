package br.com.inovarsistemas.kiosk

import android.Manifest
import android.app.ActivityManager
import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.os.UserManager
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class KioskModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private val policy
    get() = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
  private val admin
    get() = ComponentName(context, KioskAdminReceiver::class.java)
  private val home
    get() = ComponentName(context.packageName, "br.com.inovarsistemas.kiosk.Home")
  private val isOwner
    get() = policy.isDeviceOwnerApp(context.packageName)

  override fun definition() = ModuleDefinition {
    Name("Kiosk")

    Function("isOwner") { isOwner }

    AsyncFunction("lock") {
      if (!isOwner) return@AsyncFunction false
      val activity = appContext.throwingActivity
      policy.setLockTaskPackages(admin, arrayOf(context.packageName))
      // Sem botão início, recentes, notificações nem menu de desligar.
      policy.setLockTaskFeatures(admin, DevicePolicyManager.LOCK_TASK_FEATURE_NONE)
      policy.addUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
      // Sem a tela de bloqueio do Android; não tem efeito se o tablet tiver PIN.
      policy.setKeyguardDisabled(admin, true)
      // O pedido de permissão não abre com o tablet travado, e o QR de pareamento precisa da câmera.
      policy.setPermissionGrantState(
        admin, context.packageName, Manifest.permission.CAMERA, DevicePolicyManager.PERMISSION_GRANT_STATE_GRANTED
      )
      // Vira a tela inicial: se o tablet reiniciar, ele volta direto para o app.
      setHomeEnabled(true)
      val filter = IntentFilter(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_HOME)
        addCategory(Intent.CATEGORY_DEFAULT)
      }
      policy.clearPackagePersistentPreferredActivities(admin, context.packageName)
      policy.addPersistentPreferredActivity(admin, filter, home)
      val manager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      if (manager.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_LOCKED) activity.startLockTask()
      true
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("release") {
      if (isOwner) loosen()
      openAndroidHome()
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("disown") {
      if (isOwner) {
        loosen()
        @Suppress("DEPRECATION")
        policy.clearDeviceOwnerApp(context.packageName)
      }
      openAndroidHome()
    }.runOnQueue(Queues.MAIN)
  }

  private fun loosen() {
    val manager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
    if (manager.lockTaskModeState != ActivityManager.LOCK_TASK_MODE_NONE) appContext.throwingActivity.stopLockTask()
    policy.clearPackagePersistentPreferredActivities(admin, context.packageName)
    setHomeEnabled(false)
    policy.setKeyguardDisabled(admin, false)
    policy.clearUserRestriction(admin, UserManager.DISALLOW_SAFE_BOOT)
  }

  private fun setHomeEnabled(enabled: Boolean) = context.packageManager.setComponentEnabledSetting(
    home,
    if (enabled) PackageManager.COMPONENT_ENABLED_STATE_ENABLED else PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
    PackageManager.DONT_KILL_APP
  )

  private fun openAndroidHome() = appContext.throwingActivity.startActivity(
    Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
  )
}
