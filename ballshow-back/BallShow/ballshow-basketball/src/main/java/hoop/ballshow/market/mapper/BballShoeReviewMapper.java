package hoop.ballshow.market.mapper;

import java.util.List;
import hoop.ballshow.market.domain.BballShoeReview;

/**
 * 球鞋评价Mapper接口
 *
 * @author ballshow
 * @date 2026-03-15
 */
public interface BballShoeReviewMapper
{
    List<BballShoeReview> selectReviewListByShoeId(Long shoeId);

    BballShoeReview selectReviewByTradeId(Long tradeId);

    int insertReview(BballShoeReview review);

    int deleteReviewByTradeId(Long tradeId);
}
