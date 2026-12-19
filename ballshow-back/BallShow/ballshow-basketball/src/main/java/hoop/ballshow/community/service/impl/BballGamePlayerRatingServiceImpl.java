package hoop.ballshow.community.service.impl;

import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.community.domain.BballGamePlayerRating;
import hoop.ballshow.community.mapper.BballGamePlayerRatingMapper;
import hoop.ballshow.community.service.IBballGamePlayerRatingService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.Collections;
import java.util.List;
import java.util.Map;

@Service
public class BballGamePlayerRatingServiceImpl implements IBballGamePlayerRatingService
{
    @Resource
    private BballGamePlayerRatingMapper mapper;

    @Override
    public BballGamePlayerRating submitPlayerRating(String gameId, String playerId, String playerName,
                                                    Long userId, Integer score, String comment)
    {
        if (StringUtils.isEmpty(gameId) || StringUtils.isEmpty(playerId) || userId == null
                || score == null || score < 1 || score > 5)
        {
            throw new IllegalArgumentException("参数无效：gameId、playerId、userId、score(1-5)必填");
        }
        BballGamePlayerRating existing = mapper.selectByGameUserPlayer(gameId, userId, playerId);
        BballGamePlayerRating record = new BballGamePlayerRating();
        record.setGameId(gameId);
        record.setPlayerId(playerId);
        record.setPlayerName(StringUtils.isNotEmpty(playerName) ? playerName : null);
        record.setUserId(userId);
        record.setScore(score);
        record.setComment(StringUtils.isNotEmpty(comment) ? comment.trim() : null);

        if (existing != null)
        {
            record.setId(existing.getId());
            mapper.update(record);
            record.setCreateTime(existing.getCreateTime());
        }
        else
        {
            mapper.insert(record);
        }
        return mapper.selectByGameUserPlayer(gameId, userId, playerId);
    }

    @Override
    public BballGamePlayerRating getMyRatingForPlayer(String gameId, Long userId, String playerId)
    {
        if (StringUtils.isEmpty(gameId) || userId == null || StringUtils.isEmpty(playerId))
        {
            return null;
        }
        return mapper.selectByGameUserPlayer(gameId, userId, playerId);
    }

    @Override
    public List<BballGamePlayerRating> getMyRatingsForGame(String gameId, Long userId)
    {
        if (StringUtils.isEmpty(gameId) || userId == null)
        {
            return Collections.emptyList();
        }
        return mapper.selectByGameAndUser(gameId, userId);
    }

    @Override
    public List<Map<String, Object>> getPlayerRatingStats(String gameId)
    {
        if (StringUtils.isEmpty(gameId))
        {
            return Collections.emptyList();
        }
        List<Map<String, Object>> stats = mapper.selectAvgByGameAndPlayer(gameId);
        List<Map<String, Object>> comments = mapper.selectReviewsWithCommentsByGame(gameId);
        java.util.Map<String, Map<String, Object>> hotByPlayer = new java.util.LinkedHashMap<>();
        for (Map<String, Object> row : comments)
        {
            String pid = String.valueOf(row.get("playerId"));
            if (!hotByPlayer.containsKey(pid))
            {
                Map<String, Object> hot = new java.util.HashMap<>();
                hot.put("authorName", row.get("authorName"));
                hot.put("comment", row.get("comment"));
                hot.put("createTime", row.get("createTime"));
                hotByPlayer.put(pid, hot);
            }
        }
        for (Map<String, Object> s : stats)
        {
            Object hot = hotByPlayer.get(String.valueOf(s.get("playerId")));
            s.put("hotComment", hot);
        }
        return stats;
    }

    @Override
    public List<Map<String, Object>> getPlayerReviews(String gameId, String playerId)
    {
        if (StringUtils.isEmpty(gameId) || StringUtils.isEmpty(playerId))
        {
            return Collections.emptyList();
        }
        return mapper.selectReviewsByGameAndPlayer(gameId, playerId);
    }
}
