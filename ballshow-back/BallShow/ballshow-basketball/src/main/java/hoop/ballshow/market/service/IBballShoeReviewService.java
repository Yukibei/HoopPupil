package hoop.ballshow.market.service;

import java.util.List;
import hoop.ballshow.market.domain.BballShoeReview;

/**
 * 球鞋评价Service接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface IBballShoeReviewService
{
    int addReview(BballShoeReview review);

    List<BballShoeReview> selectReviewListByShoeId(Long shoeId);

    Double getShoeAvgRating(Long shoeId);
}
