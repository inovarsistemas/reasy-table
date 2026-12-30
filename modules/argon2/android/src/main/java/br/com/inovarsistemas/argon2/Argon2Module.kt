package br.com.inovarsistemas.argon2

import com.lambdapioneer.argon2kt.Argon2Kt
import com.lambdapioneer.argon2kt.Argon2Mode
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class Argon2Module : Module() {
  private val argon2 by lazy { Argon2Kt() }

  override fun definition() = ModuleDefinition {
    Name("Argon2")

    // Os parâmetros e o sal vêm no próprio hash (formato PHC).
    AsyncFunction("verify") { hash: String, password: String ->
      argon2.verify(Argon2Mode.ARGON2_ID, hash, password.toByteArray(Charsets.UTF_8))
    }
  }
}
