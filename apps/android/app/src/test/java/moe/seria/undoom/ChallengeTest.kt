package moe.seria.undoom

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

// Mirrors packages/engine/test/challenge.test.ts.
class ChallengeTest {
    @Test
    fun eachPauseTodayDoublesTheWaitAndAdds20CharactersUpToTheFifth() {
        val sizes = listOf(0, 1, 4, 9).map { newChallenge(it).let { c -> c.waitMs / 60_000 to c.text.replace(" ", "").length } }
        assertEquals(listOf(1L to 40, 2L to 60, 16L to 120, 16L to 120), sizes)
    }

    @Test
    fun textComesInGroupsOfFive() {
        assertTrue(Regex("^([a-zA-Z2-9]{5} ){7}[a-zA-Z2-9]{5}$").matches(newChallenge(0).text))
    }

    @Test
    fun typingIgnoresSpacesAndFlagsTheFirstWrongCharacter() {
        val c = Challenge(0, "abcde fghij")
        assertEquals(TypingResult.Typing, checkTyping(c, ""))
        assertEquals(TypingResult.Typing, checkTyping(c, "abcdef"))
        assertEquals(TypingResult.Typo, checkTyping(c, "abcdx"))
        assertEquals(TypingResult.Done, checkTyping(c, "abcde fghij"))
        assertEquals(TypingResult.Done, checkTyping(c, "abcdefghij"))
        assertEquals(TypingResult.Typo, checkTyping(c, "ABCDEfghij"))
    }

    @Test
    fun aPauseOfSeveralTargetsCountsOnce() {
        assertEquals(2, pausesSince(listOf(50, 100, 100, 200), 100))
    }
}
