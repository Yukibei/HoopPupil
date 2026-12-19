package hoop.ballshow.community.mapper;

import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballLike;

public interface BballLikeMapper
{
    public BballLike selectLike(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);
    public int insertBballLike(BballLike bballLike);
    public int deleteBballLike(@Param("userId") Long userId, @Param("targetType") String targetType, @Param("targetId") Long targetId);
    public int selectLikeCount(@Param("targetType") String targetType, @Param("targetId") Long targetId);
}