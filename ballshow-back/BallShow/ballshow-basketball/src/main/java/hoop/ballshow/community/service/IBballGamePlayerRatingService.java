package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.BballGamePlayerRating;

import java.util.List;
import java.util.Map;

public interface IBballGamePlayerRatingService
{
    BballGamePlayerRating submitPlayerRating(String gameId, String playerId, String playerName,
                                             Long userId, Integer score, String comment);

    BballGamePlayerRating getMyRatingForPlayer(String gameId, Long userId, String playerId);

    List<BballGamePlayerRating> getMyRatingsForGame(String gameId, Long userId);

    List<Map<String, Object>> getPlayerRatingStats(String gameId);

    List<Map<String, Object>> getPlayerReviews(String gameId, String playerId);
}
