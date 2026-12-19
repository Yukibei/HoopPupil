package hoop.ballshow.community.service;

public interface IBballLikeService
{
    /** 点赞/取消点赞（toggle），返回 true=点赞 false=取消 */
    public boolean toggleLike(String targetType, Long targetId);
    /** 是否已点赞 */
    public boolean isLiked(Long userId, String targetType, Long targetId);
}