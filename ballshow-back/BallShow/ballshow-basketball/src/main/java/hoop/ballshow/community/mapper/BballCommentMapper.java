package hoop.ballshow.community.mapper;

import java.util.List;
import hoop.ballshow.community.domain.BballComment;

public interface BballCommentMapper
{
    public BballComment selectBballCommentByCommentId(Long commentId);
    public List<BballComment> selectBballCommentList(BballComment bballComment);
    public int insertBballComment(BballComment bballComment);
    public int deleteBballCommentByCommentId(Long commentId);
    public int deleteBballCommentByCommentIds(Long[] commentIds);
    /** 评论点赞数+1 */
    public int incrLikeCount(Long commentId);
    /** 评论点赞数-1（防负数） */
    public int decrLikeCount(Long commentId);
}