package hoop.ballshow.reid.service.impl;

import hoop.ballshow.reid.domain.BballReidVideoResult;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ReidVideoResultReducerTest
{
    private final ReidVideoResultReducer reducer = new ReidVideoResultReducer();

    @Test
    void stabilizeResults_shouldUseDominantCandidateAndDropWeakNoise()
    {
        List<ReidVideoResultReducer.VideoObservation> observations = Arrays.asList(
            observation(1, 0.1, 7L, "Leonard", "0020039_a", 0.93, 1001L),
            observation(2, 0.2, 8L, "George", "0099001_b", 0.59, 1001L),
            observation(3, 0.3, 7L, "Leonard", "0020039_c", 0.91, 1001L),
            observation(4, 0.4, 99L, "Noise", "noise_1", 0.55, 2002L)
        );

        List<BballReidVideoResult> results = reducer.stabilizeResults(66L, observations);

        assertEquals(3, results.size());
        assertEquals(7L, results.get(0).getPlayerId());
        assertEquals("Leonard", results.get(0).getPlayerName());
        assertEquals("0020039_c", results.get(0).getImgId());
        assertEquals(7L, results.get(2).getPlayerId());
    }

    @Test
    void buildTimelineSegments_shouldSplitWhenFrameGapTooLarge()
    {
        List<BballReidVideoResult> results = Arrays.asList(
            result(1, 0.1, 7L, "Leonard", "0020039_a", 0.92),
            result(2, 0.2, 7L, "Leonard", "0020039_a", 0.90),
            result(4, 0.4, 7L, "Leonard", "0020039_a", 0.91),
            result(1, 0.1, 10L, "Curry", "0030001_a", 0.88),
            result(2, 0.2, 10L, "Curry", "0030001_a", 0.87)
        );

        List<Map<String, Object>> segments = reducer.buildTimelineSegments(results);

        assertEquals(3, segments.size());
        assertEquals(2, segments.get(0).get("frameCount"));
        assertEquals(2, segments.get(1).get("frameCount"));
        assertEquals(1, segments.get(2).get("frameCount"));
    }

    private ReidVideoResultReducer.VideoObservation observation(
        int frameIndex,
        double timestampSec,
        Long playerId,
        String playerName,
        String imgId,
        double score,
        Long personId
    )
    {
        return new ReidVideoResultReducer.VideoObservation(
            frameIndex,
            BigDecimal.valueOf(timestampSec),
            playerId,
            playerName,
            imgId,
            BigDecimal.valueOf(score),
            personId
        );
    }

    private BballReidVideoResult result(
        int frameIndex,
        double timestampSec,
        Long playerId,
        String playerName,
        String imgId,
        double score
    )
    {
        BballReidVideoResult result = new BballReidVideoResult();
        result.setTaskId(1L);
        result.setFrameIndex(frameIndex);
        result.setTimestampSec(BigDecimal.valueOf(timestampSec));
        result.setPlayerId(playerId);
        result.setPlayerName(playerName);
        result.setImgId(imgId);
        result.setScore(BigDecimal.valueOf(score));
        return result;
    }
}
