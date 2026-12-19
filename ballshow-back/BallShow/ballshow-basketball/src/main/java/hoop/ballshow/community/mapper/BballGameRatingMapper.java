package hoop.ballshow.community.mapper;

import hoop.ballshow.community.domain.BballGameRating;
import org.apache.ibatis.annotations.Param;

import java.util.List;
import java.util.Map;

public interface BballGameRatingMapper
{
    BballGameRating selectByGameAndUser(@Param("gameId") String gameId, @Param("userId") Long userId);
    List<BballGameRating> selectListByGameId(String gameId);
    List<Map<String, Object>> selectAvgByGameId(String gameId);
    int insert(BballGameRating record);
    int update(BballGameRating record);
}
