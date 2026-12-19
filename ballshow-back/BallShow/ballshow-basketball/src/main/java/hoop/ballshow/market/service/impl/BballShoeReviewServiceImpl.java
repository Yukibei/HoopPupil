package hoop.ballshow.market.service.impl;

import java.util.List;
import hoop.ballshow.common.exception.ServiceException;
import hoop.ballshow.common.utils.DateUtils;
import hoop.ballshow.market.domain.BballShoeReview;
import hoop.ballshow.market.domain.BballShoeTrade;
import hoop.ballshow.market.mapper.BballShoeReviewMapper;
import hoop.ballshow.market.mapper.BballShoeTradeMapper;
import hoop.ballshow.market.service.IBballShoeReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * 球鞋评价Service业务层处理
 *
 * @author ballshow
 * @date 2026-03-15
 */
@Service
public class BballShoeReviewServiceImpl implements IBballShoeReviewService
{
    @Autowired
    private BballShoeReviewMapper reviewMapper;

    @Autowired
    private BballShoeTradeMapper tradeMapper;

    @Override
    public int addReview(BballShoeReview review)
    {
        // 校验交易存在且已完成
        BballShoeTrade trade = tradeMapper.selectBballShoeTradeByTradeId(review.getTradeId());
        if (trade == null)
        {
            throw new ServiceException("交易不存在");
        }
        if (!"3".equals(trade.getStatus()))
        {
            throw new ServiceException("交易未完成，无法评价");
        }
        // 校验未重复评价
        BballShoeReview existing = reviewMapper.selectReviewByTradeId(review.getTradeId());
        if (existing != null)
        {
            throw new ServiceException("该交易已评价，不可重复评价");
        }
        // 设置球鞋ID
        review.setShoeId(trade.getShoeId());
        review.setCreateTime(DateUtils.getNowDate());
        return reviewMapper.insertReview(review);
    }

    @Override
    public List<BballShoeReview> selectReviewListByShoeId(Long shoeId)
    {
        return reviewMapper.selectReviewListByShoeId(shoeId);
    }

    @Override
    public Double getShoeAvgRating(Long shoeId)
    {
        List<BballShoeReview> reviews = reviewMapper.selectReviewListByShoeId(shoeId);
        if (reviews == null || reviews.isEmpty())
        {
            return 0.0;
        }
        double sum = 0;
        for (BballShoeReview r : reviews)
        {
            sum += r.getRating();
        }
        return Math.round(sum / reviews.size() * 10.0) / 10.0;
    }
}
