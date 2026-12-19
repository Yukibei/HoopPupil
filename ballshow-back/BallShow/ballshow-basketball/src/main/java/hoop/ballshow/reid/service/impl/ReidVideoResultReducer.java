package hoop.ballshow.reid.service.impl;

import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.reid.domain.BballReidVideoResult;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

final class ReidVideoResultReducer
{
    private static final int MIN_STABLE_OBSERVATIONS = 2;
    private static final double MIN_SINGLE_OBSERVATION_SCORE = 0.82d;
    private static final int MAX_TIMELINE_FRAME_GAP = 1;

    List<BballReidVideoResult> stabilizeResults(Long taskId, List<VideoObservation> observations)
    {
        if (observations == null || observations.isEmpty())
        {
            return new ArrayList<>();
        }

        Map<String, List<VideoObservation>> grouped = new LinkedHashMap<>();
        for (VideoObservation observation : observations)
        {
            if (observation == null || observation.identityGroupKey() == null)
            {
                continue;
            }
            grouped.computeIfAbsent(observation.identityGroupKey(), key -> new ArrayList<>()).add(observation);
        }

        List<BballReidVideoResult> stabilized = new ArrayList<>();
        for (List<VideoObservation> group : grouped.values())
        {
            CandidateSummary summary = summarize(group);
            if (!shouldKeepGroup(group, summary, grouped.size()))
            {
                continue;
            }
            for (VideoObservation observation : group)
            {
                BballReidVideoResult result = new BballReidVideoResult();
                result.setTaskId(taskId);
                result.setFrameIndex(observation.getFrameIndex());
                result.setTimestampSec(observation.getTimestampSec());
                result.setFrameImgUrl(null);
                result.setImgId(summary.imgId);
                result.setPlayerId(summary.playerId);
                result.setPlayerName(summary.playerName);
                result.setPersonId(observation.getPersonId());
                result.setScore(summary.averageScore());
                stabilized.add(result);
            }
        }

        stabilized.sort(Comparator
            .comparing(BballReidVideoResult::getFrameIndex, Comparator.nullsLast(Integer::compareTo))
            .thenComparing(BballReidVideoResult::getPersonId, Comparator.nullsLast(Long::compareTo))
            .thenComparing(BballReidVideoResult::getPlayerId, Comparator.nullsLast(Long::compareTo))
            .thenComparing(BballReidVideoResult::getImgId, Comparator.nullsLast(String::compareTo)));
        return stabilized;
    }

    List<Map<String, Object>> buildTimelineSegments(List<BballReidVideoResult> results)
    {
        List<Map<String, Object>> segments = new ArrayList<>();
        if (results == null || results.isEmpty())
        {
            return segments;
        }

        Map<String, List<BballReidVideoResult>> grouped = new LinkedHashMap<>();
        for (BballReidVideoResult result : results)
        {
            String key = timelineIdentityKey(result);
            if (key == null)
            {
                continue;
            }
            grouped.computeIfAbsent(key, ignored -> new ArrayList<>()).add(result);
        }

        for (List<BballReidVideoResult> group : grouped.values())
        {
            group.sort(Comparator.comparing(BballReidVideoResult::getFrameIndex, Comparator.nullsLast(Integer::compareTo)));
            appendGroupSegments(group, segments);
        }

        segments.sort(Comparator.comparing(segment -> (BigDecimal) segment.get("startSec"), Comparator.nullsLast(BigDecimal::compareTo)));
        return segments;
    }

    private void appendGroupSegments(List<BballReidVideoResult> group, List<Map<String, Object>> segments)
    {
        BballReidVideoResult start = null;
        BballReidVideoResult previous = null;
        BigDecimal scoreSum = BigDecimal.ZERO;
        int frameCount = 0;

        for (BballReidVideoResult current : group)
        {
            if (start == null)
            {
                start = current;
                previous = current;
                scoreSum = safeScore(current.getScore());
                frameCount = 1;
                continue;
            }

            Integer prevFrameIndex = previous.getFrameIndex();
            Integer currentFrameIndex = current.getFrameIndex();
            boolean sameSegment = prevFrameIndex != null && currentFrameIndex != null
                && currentFrameIndex - prevFrameIndex <= MAX_TIMELINE_FRAME_GAP;

            if (sameSegment)
            {
                previous = current;
                scoreSum = scoreSum.add(safeScore(current.getScore()));
                frameCount++;
                continue;
            }

            segments.add(buildSegment(start, previous, scoreSum, frameCount));
            start = current;
            previous = current;
            scoreSum = safeScore(current.getScore());
            frameCount = 1;
        }

        if (start != null && previous != null)
        {
            segments.add(buildSegment(start, previous, scoreSum, frameCount));
        }
    }

    private Map<String, Object> buildSegment(
        BballReidVideoResult start,
        BballReidVideoResult end,
        BigDecimal scoreSum,
        int frameCount
    )
    {
        Map<String, Object> segment = new HashMap<>();
        segment.put("playerId", start.getPlayerId());
        segment.put("playerName", displayName(start));
        segment.put("personId", start.getPersonId());
        segment.put("imgId", start.getImgId());
        segment.put("startSec", start.getTimestampSec());
        segment.put("endSec", end.getTimestampSec());
        segment.put("frameCount", frameCount);
        if (frameCount > 0)
        {
            segment.put("avgScore", scoreSum.divide(BigDecimal.valueOf(frameCount), 4, BigDecimal.ROUND_HALF_UP));
        }
        return segment;
    }

    private CandidateSummary summarize(List<VideoObservation> group)
    {
        Map<String, CandidateSummary> candidates = new LinkedHashMap<>();
        for (VideoObservation observation : group)
        {
            String key = observation.candidateKey();
            if (key == null)
            {
                continue;
            }
            CandidateSummary summary = candidates.computeIfAbsent(key, ignored -> CandidateSummary.from(observation));
            summary.observe(observation);
        }
        return candidates.values().stream()
            .max(Comparator
                .comparingInt((CandidateSummary item) -> item.hits)
                .thenComparing(item -> item.scoreSum)
                .thenComparing(item -> item.bestScore))
            .orElseGet(() -> CandidateSummary.from(group.get(0)));
    }

    private boolean shouldKeepGroup(List<VideoObservation> group, CandidateSummary summary, int groupCount)
    {
        if (group.size() >= MIN_STABLE_OBSERVATIONS)
        {
            return true;
        }
        return groupCount <= 1 || summary.bestScore.doubleValue() >= MIN_SINGLE_OBSERVATION_SCORE;
    }

    private String timelineIdentityKey(BballReidVideoResult result)
    {
        if (result.getPersonId() != null)
        {
            return "person:" + result.getPersonId();
        }
        if (result.getPlayerId() != null)
        {
            return "player:" + result.getPlayerId();
        }
        if (StringUtils.isNotEmpty(result.getImgId()))
        {
            return "img:" + result.getImgId();
        }
        return null;
    }

    private String displayName(BballReidVideoResult result)
    {
        if (StringUtils.isNotEmpty(result.getPlayerName()))
        {
            return result.getPlayerName();
        }
        return StringUtils.isNotEmpty(result.getImgId()) ? "图库:" + result.getImgId() : "未知";
    }

    private BigDecimal safeScore(BigDecimal score)
    {
        return score != null ? score : BigDecimal.ZERO;
    }

    static final class VideoObservation
    {
        private final Integer frameIndex;
        private final BigDecimal timestampSec;
        private final Long playerId;
        private final String playerName;
        private final String imgId;
        private final BigDecimal score;
        private final Long personId;

        VideoObservation(Integer frameIndex, BigDecimal timestampSec, Long playerId, String playerName, String imgId, BigDecimal score, Long personId)
        {
            this.frameIndex = frameIndex;
            this.timestampSec = timestampSec;
            this.playerId = playerId;
            this.playerName = playerName;
            this.imgId = imgId;
            this.score = score;
            this.personId = personId;
        }

        Integer getFrameIndex() { return frameIndex; }

        BigDecimal getTimestampSec() { return timestampSec; }

        Long getPlayerId() { return playerId; }

        String getPlayerName() { return playerName; }

        String getImgId() { return imgId; }

        BigDecimal getScore() { return score; }

        Long getPersonId() { return personId; }

        String identityGroupKey()
        {
            if (personId != null)
            {
                return "person:" + personId;
            }
            return candidateKey();
        }

        String candidateKey()
        {
            if (playerId != null)
            {
                return "player:" + playerId;
            }
            if (StringUtils.isNotEmpty(imgId))
            {
                return "img:" + imgId;
            }
            return null;
        }
    }

    private static final class CandidateSummary
    {
        private Long playerId;
        private String playerName;
        private String imgId;
        private int hits;
        private BigDecimal scoreSum = BigDecimal.ZERO;
        private BigDecimal bestScore = BigDecimal.ZERO;

        static CandidateSummary from(VideoObservation observation)
        {
            CandidateSummary summary = new CandidateSummary();
            summary.playerId = observation.getPlayerId();
            summary.playerName = observation.getPlayerName();
            summary.imgId = observation.getImgId();
            return summary;
        }

        void observe(VideoObservation observation)
        {
            hits++;
            if (StringUtils.isNotEmpty(observation.getPlayerName()))
            {
                playerName = observation.getPlayerName();
            }
            if (StringUtils.isNotEmpty(observation.getImgId()))
            {
                imgId = observation.getImgId();
            }
            if (observation.getPlayerId() != null)
            {
                playerId = observation.getPlayerId();
            }
            BigDecimal currentScore = observation.getScore() != null ? observation.getScore() : BigDecimal.ZERO;
            scoreSum = scoreSum.add(currentScore);
            if (currentScore.compareTo(bestScore) > 0)
            {
                bestScore = currentScore;
            }
        }

        BigDecimal averageScore()
        {
            if (hits <= 0)
            {
                return BigDecimal.ZERO;
            }
            return scoreSum.divide(BigDecimal.valueOf(hits), 4, BigDecimal.ROUND_HALF_UP);
        }
    }
}
