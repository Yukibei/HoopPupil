package hoop.ballshow.community.service.impl;

import hoop.ballshow.common.utils.SecurityUtils;
import hoop.ballshow.common.utils.StringUtils;
import hoop.ballshow.community.domain.BballGameRating;
import hoop.ballshow.community.mapper.BballGameRatingMapper;
import hoop.ballshow.community.service.IBballGameRatingService;
import org.springframework.stereotype.Service;

import javax.annotation.Resource;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class BballGameRatingServiceImpl implements IBballGameRatingService
{
    @Resource
    private BballGameRatingMapper gameRatingMapper;

    @Override
    public BballGameRating submitRating(String gameId, Long userId, Integer score, String comment)
    {
        if (StringUtils.isEmpty(gameId) || userId == null || score == null || score < 1 || score > 10)
        {
            throw new IllegalArgumentException("参数无效：gameId、userId、score(1-10)必填");
        }
        BballGameRating existing = gameRatingMapper.selectByGameAndUser(gameId, userId);
        BballGameRating record = new BballGameRating();
        record.setGameId(gameId);
        record.setUserId(userId);
        record.setScore(score);
        record.setComment(StringUtils.isNotEmpty(comment) ? comment.trim() : null);
        if (existing != null)
        {
            record.setId(existing.getId());
            gameRatingMapper.update(record);
            record.setCreateTime(existing.getCreateTime());
        }
        else
        {
            gameRatingMapper.insert(record);
        }
        return gameRatingMapper.selectByGameAndUser(gameId, userId);
    }

    @Override
    public BballGameRating getMyRating(String gameId, Long userId)
    {
        if (StringUtils.isEmpty(gameId) || userId == null) return null;
        return gameRatingMapper.selectByGameAndUser(gameId, userId);
    }

    @Override
    public List<BballGameRating> listRatings(String gameId)
    {
        if (StringUtils.isEmpty(gameId)) return Collections.emptyList();
        return gameRatingMapper.selectListByGameId(gameId);
    }

    @Override
    public Map<String, Object> getGameRatingStats(String gameId)
    {
        Map<String, Object> result = new HashMap<>();
        result.put("avgScore", 0);
        result.put("ratingCount", 0);
        if (StringUtils.isEmpty(gameId)) return result;
        List<Map<String, Object>> list = gameRatingMapper.selectAvgByGameId(gameId);
        if (list != null && !list.isEmpty())
        {
            Map<String, Object> row = list.get(0);
            Object avg = row.get("avgScore");
            Object count = row.get("ratingCount");
            result.put("avgScore", avg != null ? ((Number) avg).doubleValue() : 0);
            result.put("ratingCount", count != null ? ((Number) count).intValue() : 0);
        }
        return result;
    }
}
