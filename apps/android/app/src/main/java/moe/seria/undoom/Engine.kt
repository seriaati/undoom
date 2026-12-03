package moe.seria.undoom

import kotlin.random.Random
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

// Port of packages/engine. Behaviour must match the TypeScript; spec/vectors checks both.

/** All times are epoch milliseconds in server time. */
@Serializable
data class TargetState(
    val usedMs: Long,
    val lastActiveAt: Long?,
    val restUntil: Long?,
    /** End of the latest pause, which may be in the past. */
    val pausedUntil: Long? = null,
)

val initialState = TargetState(0, null, null)

data class Limits(val sessionMs: Long, val restMs: Long)

/** [pausedUntil] is set while a pause is on. */
data class Status(val blocked: Boolean, val restUntil: Long?, val remainingMs: Long, val pausedUntil: Long? = null)

@Serializable
sealed interface SyncEvent {
    val eventId: String
    val targetId: String
    val time: Long
}

@Serializable
@SerialName("usage")
data class Usage(
    override val eventId: String,
    override val targetId: String,
    val startAt: Long,
    val durationMs: Long,
) : SyncEvent {
    override val time get() = startAt
}

// Clients no longer send unlocks; stored events from older versions still have them.
@Serializable
@SerialName("unlock")
data class Unlock(override val eventId: String, override val targetId: String, val at: Long) : SyncEvent {
    override val time get() = at
}

@Serializable
@SerialName("pause")
data class Pause(override val eventId: String, override val targetId: String, val at: Long, val until: Long) : SyncEvent {
    override val time get() = at
}

@Serializable
@SerialName("resume")
data class Resume(override val eventId: String, override val targetId: String, val at: Long) : SyncEvent {
    override val time get() = at
}

fun applyUsage(state: TargetState, limits: Limits, startAt: Long, durationMs: Long): TargetState {
    val pausedUntil = state.pausedUntil
    if (pausedUntil != null && startAt < pausedUntil) {
        val endAt = startAt + durationMs
        return if (endAt <= pausedUntil) state else applyUsage(state, limits, pausedUntil, endAt - pausedUntil)
    }

    val lastActiveAt = maxOf(state.lastActiveAt ?: Long.MIN_VALUE, startAt + durationMs)

    // Usage inside a rest only happens when offline usage from several devices is
    // merged. The user wasn't actually resting, so the rest restarts after it.
    if (state.restUntil != null && startAt < state.restUntil) {
        return state.copy(usedMs = 0, lastActiveAt = lastActiveAt, restUntil = lastActiveAt + limits.restMs)
    }

    val awayLongEnough = state.lastActiveAt != null && startAt - state.lastActiveAt >= limits.restMs
    val usedMs = (if (awayLongEnough) 0 else state.usedMs) + durationMs

    if (usedMs >= limits.sessionMs) {
        return state.copy(usedMs = 0, lastActiveAt = lastActiveAt, restUntil = lastActiveAt + limits.restMs)
    }
    return state.copy(usedMs = usedMs, lastActiveAt = lastActiveAt, restUntil = null)
}

fun applyUnlock(state: TargetState) = state.copy(usedMs = 0, restUntil = null)

/** Ends any rest. Usage until [until] doesn't count, and a fresh session starts after it. */
fun applyPause(state: TargetState, until: Long) = state.copy(usedMs = 0, restUntil = null, pausedUntil = until)

fun applyResume(state: TargetState, at: Long): TargetState {
    val pausedUntil = state.pausedUntil
    return if (pausedUntil != null && at < pausedUntil) state.copy(pausedUntil = at) else state
}

fun status(state: TargetState, limits: Limits, now: Long): Status {
    if (state.pausedUntil != null && now < state.pausedUntil) {
        return Status(false, null, limits.sessionMs, state.pausedUntil)
    }
    if (state.restUntil != null && now < state.restUntil) {
        return Status(true, state.restUntil, 0)
    }
    val awayLongEnough = state.lastActiveAt != null && now - state.lastActiveAt >= limits.restMs
    val usedMs = if (awayLongEnough) 0 else state.usedMs
    return Status(false, null, limits.sessionMs - usedMs)
}

/** Order-independent and idempotent: events are deduplicated by eventId and applied in time order. */
fun replay(limits: Limits, events: List<SyncEvent>, from: TargetState = initialState): TargetState =
    events.associateBy { it.eventId }.values
        .sortedWith(compareBy<SyncEvent> { it.time }.thenBy { it.eventId })
        .fold(from) { state, e ->
            when (e) {
                is Usage -> applyUsage(state, limits, e.startAt, e.durationMs)
                is Unlock -> applyUnlock(state)
                is Pause -> applyPause(state, e.until)
                is Resume -> applyResume(state, e.at)
            }
        }

val PAUSE_OPTIONS_MS = listOf(15L, 30L, 60L, 120L).map { it * 60_000 }
const val MAX_PAUSE_MS = 120 * 60_000L

/** [text] is groups of five characters separated by spaces, which don't have to be typed. */
data class Challenge(val waitMs: Long, val text: String)

// Lookalikes (0/O, 1/l/I) are left out so a failed attempt is a typo, not a misreading.
private const val CHALLENGE_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"

// From the fifth pause of the day on, the challenge stays at a 16 min wait and 120 characters.
private const val MAX_CHALLENGE_LEVEL = 4

/** Each pause already taken today doubles the wait and adds 20 characters. */
fun newChallenge(pausesToday: Int, random: Random = Random.Default): Challenge {
    val level = pausesToday.coerceIn(0, MAX_CHALLENGE_LEVEL)
    val text = (0 until 40 + 20 * level)
        .map { CHALLENGE_CHARS[random.nextInt(CHALLENGE_CHARS.length)] }
        .chunked(5) { it.joinToString("") }
        .joinToString(" ")
    return Challenge(60_000L shl level, text)
}

enum class TypingResult { Typing, Typo, Done }

fun checkTyping(challenge: Challenge, input: String): TypingResult {
    val expected = challenge.text.replace(" ", "")
    val typed = input.replace(" ", "")
    return when {
        typed == expected -> TypingResult.Done
        expected.startsWith(typed) -> TypingResult.Typing
        else -> TypingResult.Typo
    }
}

/** Pauses taken since [since]. A pause of several targets at once has one time and counts once. */
fun pausesSince(pauseTimes: List<Long>, since: Long) = pauseTimes.filter { it >= since }.toSet().size

@Serializable
data class Entry(val id: String, val name: String, val domains: List<String>, val packages: List<String>)

@Serializable
sealed interface PendingChange {
    @Serializable
    @SerialName("update")
    data class Update(
        val entryIds: List<String>,
        val sessionMs: Long,
        val restMs: Long,
        val excludeDomains: List<String> = emptyList(),
    ) : PendingChange

    @Serializable
    @SerialName("delete")
    data object Delete : PendingChange
}

@Serializable
data class Target(
    val id: String,
    /** null for a single-entry target; groups have a name. */
    val name: String?,
    val entryIds: List<String>,
    val sessionMs: Long,
    val restMs: Long,
    /** A loosening change made while the target was resting. It applies when the rest ends. */
    val pending: PendingChange?,
    /** Subdomains of the target's sites that don't count. Android only matches apps, so it just carries them. */
    val excludeDomains: List<String> = emptyList(),
) {
    val limits get() = Limits(sessionMs, restMs)
}

@Serializable
data class Config(val version: Long, val targets: List<Target>, val customEntries: List<Entry>)

@Serializable
data class TargetEdit(
    val id: String,
    val name: String?,
    val entryIds: List<String>,
    val sessionMs: Long,
    val restMs: Long,
    val excludeDomains: List<String> = emptyList(),
)

@Serializable
data class ConfigEdit(val targets: List<TargetEdit>, val customEntries: List<Entry>)

val emptyConfig = Config(0, emptyList(), emptyList())

/** Applies the pending change of every target that isn't resting. */
fun effectiveConfig(config: Config, isResting: (String) -> Boolean): Config =
    config.copy(targets = config.targets.mapNotNull { target ->
        val pending = target.pending
        when {
            pending == null || isResting(target.id) -> target
            pending is PendingChange.Update -> target.copy(
                entryIds = pending.entryIds,
                sessionMs = pending.sessionMs,
                restMs = pending.restMs,
                excludeDomains = pending.excludeDomains,
                pending = null,
            )
            else -> null
        }
    })

/**
 * Applies a user's edit. Targets that aren't resting take the edit as is. For a resting
 * target, tightening applies now and loosening waits for the rest to end: the target keeps
 * the stricter of old and new settings, with the edit stored as pending.
 */
fun applyEdit(current: Config, edit: ConfigEdit, isResting: (String) -> Boolean): Config {
    val existing = LinkedHashMap(effectiveConfig(current, isResting).targets.associateBy { it.id })
    val targets = mutableListOf<Target>()

    for (next in edit.targets) {
        val old = existing.remove(next.id)
        if (old == null || !isResting(next.id)) {
            targets += next.toTarget(null)
            continue
        }
        val sessionMs = minOf(old.sessionMs, next.sessionMs)
        val restMs = maxOf(old.restMs, next.restMs)
        val entryIds = (old.entryIds + next.entryIds).distinct()
        val excludeDomains = next.excludeDomains.filter { it in old.excludeDomains }
        val loosens = sessionMs != next.sessionMs || restMs != next.restMs || entryIds.size != next.entryIds.size ||
            excludeDomains.size != next.excludeDomains.size
        targets += Target(
            next.id,
            next.name,
            entryIds,
            sessionMs,
            restMs,
            if (loosens) PendingChange.Update(next.entryIds, next.sessionMs, next.restMs, next.excludeDomains) else null,
            excludeDomains,
        )
    }

    for (removed in existing.values) {
        if (isResting(removed.id)) targets += removed.copy(pending = PendingChange.Delete)
    }

    return Config(current.version + 1, targets, edit.customEntries)
}

fun TargetEdit.toTarget(pending: PendingChange?) = Target(id, name, entryIds, sessionMs, restMs, pending, excludeDomains)

fun Target.toEdit() = TargetEdit(id, name, entryIds, sessionMs, restMs, excludeDomains)

fun targetsForPackage(config: Config, catalog: List<Entry>, pkg: String): List<Target> {
    val matched = (catalog + config.customEntries).filter { pkg in it.packages }.map { it.id }.toSet()
    return config.targets.filter { t -> t.entryIds.any { it in matched } }
}

/** What the user asked for, with every pending change applied. Clients edit from this. */
fun desiredEdit(config: Config): ConfigEdit {
    val effective = effectiveConfig(config) { false }
    return ConfigEdit(
        effective.targets.map { it.toEdit() },
        effective.customEntries,
    )
}
