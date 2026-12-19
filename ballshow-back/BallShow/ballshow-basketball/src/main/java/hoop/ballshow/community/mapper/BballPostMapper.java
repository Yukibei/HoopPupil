package hoop.ballshow.community.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballPost;
import hoop.ballshow.dashboard.vo.RecentActivityVO;

public interface BballPostMapper
{
    public BballPost selectBballPostByPostId(Long postId);
    public List<BballPost> selectBballPostList(BballPost bballPost);
    public int insertBballPost(BballPost bballPost);
    public int updateBballPost(BballPost bballPost);
    public int deleteBballPostByPostId(Long postId);
    public int deleteBballPostByPostIds(Long[] postIds);
    /** 增加评论计数 */
    public int incrementCommentCount(Long postId);
    /** 评论数-1（防负数） */
    public int decrCommentCount(Long postId);
    /** 点赞数+1 */
    public int incrLikeCount(Long postId);
    /** 点赞数-1（防负数） */
    public int decrLikeCount(Long postId);
    /** 增加/减少点赞计数 */
    public int updateLikeCount(@Param("postId") Long postId, @Param("delta") int delta);

    /** 统计帖子总数(大屏用) */
    public int countAll();

    /** 查询最近的帖子动态(大屏用) */
    public List<RecentActivityVO> selectRecentPostActivity(@Param("limit") int limit);
}