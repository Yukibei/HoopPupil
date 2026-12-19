package hoop.ballshow.community.service;

import hoop.ballshow.community.domain.BballGameRating;

import java.util.List;
import java.util.Map;

public interface IBballGameRatingService
{
    BballGameRating submitRating(String gameId, Long userId, Integer score, String comment);
    BballGameRating getMyRating(String gameId, Long userId);
    List<BballGameRating> listRatings(String gameId);
    Map<String, Object> getGameRatingStats(String gameId);
}
