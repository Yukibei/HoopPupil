package hoop.ballshow.community.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballArticle;

/**
 * 专栏文章Mapper接口
 *
 * @author yuki
 * @date 2026-03-13
 */
public interface BballArticleMapper
{
    BballArticle selectBballArticleByArticleId(Long articleId);

    List<BballArticle> selectBballArticleList(BballArticle bballArticle);

    int insertBballArticle(BballArticle bballArticle);

    int updateBballArticle(BballArticle bballArticle);

    int deleteBballArticleByArticleId(Long articleId);

    int deleteBballArticleByArticleIds(Long[] articleIds);

    int incrementViewCount(Long articleId);

    /** 批量递增浏览量（Redis 回刷用） */
    int incrementViewCountBy(@Param("articleId") Long articleId, @Param("count") int count);
}
