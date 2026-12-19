package hoop.ballshow.community.mapper;

import hoop.ballshow.community.domain.BballGamePlayerRating;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

public interface BballGamePlayerRatingMapper
{
    BballGamePlayerRating selectByGameUserPlayer(
            @Param("gameId") String gameId,
            @Param("userId") Long userId,
            @Param("playerId") String playerId);

    BballGamePlayerRating selectById(@Param("id") Long id);

    List<BballGamePlayerRating> selectByGameAndUser(
            @Param("gameId") String gameId,
            @Param("userId") Long userId);

    List<Map<String, Object>> selectAvgByGameAndPlayer(String gameId);

    List<Map<String, Object>> selectReviewsWithCommentsByGame(
            @Param("gameId") String gameId);

    List<Map<String, Object>> selectReviewsByGameAndPlayer(
            @Param("gameId") String gameId,
            @Param("playerId") String playerId);

    int insert(BballGamePlayerRating record);

    int update(BballGamePlayerRating record);

    int incrLikeCount(@Param("id") Long id);

    int decrLikeCount(@Param("id") Long id);
}
