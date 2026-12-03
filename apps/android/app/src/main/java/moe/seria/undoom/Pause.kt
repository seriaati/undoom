package moe.seria.undoom

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LifecycleEventEffect
import kotlinx.coroutines.delay

private sealed interface PauseStep {
    data object Choose : PauseStep
    data class Wait(val durationMs: Long, val challenge: Challenge, val endsAt: Long) : PauseStep
    data class Type(val durationMs: Long, val challenge: Challenge) : PauseStep
}

/** Pick a length, keep the screen open through the wait, then type the text without pasting. */
@Composable
fun PauseChallenge(title: String, onPause: (durationMs: Long) -> Unit) {
    var step by remember { mutableStateOf<PauseStep>(PauseStep.Choose) }
    var typed by remember { mutableStateOf("") }
    var typo by remember { mutableStateOf(false) }
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }

    // Leaving the screen starts over, so the wait can't run in the background.
    LifecycleEventEffect(Lifecycle.Event.ON_PAUSE) {
        step = PauseStep.Choose
        typed = ""
        typo = false
    }

    LaunchedEffect(step) {
        val wait = step as? PauseStep.Wait ?: return@LaunchedEffect
        while (true) {
            now = System.currentTimeMillis()
            if (now >= wait.endsAt) {
                step = PauseStep.Type(wait.durationMs, wait.challenge)
                break
            }
            delay(250)
        }
    }

    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text(title, fontSize = 17.sp, fontWeight = FontWeight.Bold)
        Muted("Usage during the pause doesn't count. A fresh session starts when it ends.")
        when (val s = step) {
            PauseStep.Choose -> FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                for (ms in PAUSE_OPTIONS_MS) {
                    OutlinedButton(onClick = {
                        val challenge = newChallenge(Repo.pausesToday())
                        now = System.currentTimeMillis()
                        step = PauseStep.Wait(ms, challenge, now + challenge.waitMs)
                    }) { Text(formatLimit(ms)) }
                }
            }
            is PauseStep.Wait -> Text("Stay on this screen for ${formatDuration(s.endsAt - now)}. Leaving it starts over.")
            is PauseStep.Type -> {
                val total = s.challenge.text.replace(" ", "").length
                Muted("Type this to pause for ${formatLimit(s.durationMs)}. Spaces are optional.")
                Text(s.challenge.text, fontFamily = FontFamily.Monospace, fontSize = 18.sp, lineHeight = 28.sp)
                OutlinedTextField(
                    value = typed,
                    onValueChange = { value ->
                        // One character per keystroke; anything bigger is a paste or a keyboard suggestion.
                        if (value.length > typed.length + 1) return@OutlinedTextField
                        when (checkTyping(s.challenge, value)) {
                            TypingResult.Done -> onPause(s.durationMs)
                            TypingResult.Typo -> {
                                typed = ""
                                typo = true
                            }
                            TypingResult.Typing -> {
                                typed = value
                                typo = false
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    // Password stops the keyboard from learning or suggesting the text.
                    keyboardOptions = KeyboardOptions(
                        capitalization = KeyboardCapitalization.None,
                        autoCorrectEnabled = false,
                        keyboardType = KeyboardType.Password,
                    ),
                    supportingText = { Text("${typed.replace(" ", "").length} / $total") },
                )
                AnimatedVisibility(typo) { Text("Typo. Start again from the beginning.", color = MaterialTheme.colorScheme.error) }
            }
        }
    }
}
