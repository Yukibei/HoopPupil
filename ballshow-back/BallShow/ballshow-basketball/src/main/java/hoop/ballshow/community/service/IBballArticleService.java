package hoop.ballshow.community.service;

import java.util.List;
import hoop.ballshow.community.domain.BballArticle;

/**
 * 专栏文章Service接口
 *
 * @author yuki
 * @date 2026-03-13
 */
public interface IBballArticleService
{
    BballArticle selectBballArticleByArticleId(Long articleId);

    List<BballArticle> selectBballArticleList(BballArticle bballArticle);

    int insertBballArticle(BballArticle bballArticle);

    int updateBballArticle(BballArticle bballArticle);

    int deleteBballArticleByArticleIds(Long[] articleIds);

    int deleteBballArticleByArticleId(Long articleId);
}
