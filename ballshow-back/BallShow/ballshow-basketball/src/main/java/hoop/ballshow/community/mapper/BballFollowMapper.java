package hoop.ballshow.community.mapper;

import java.util.List;
import org.apache.ibatis.annotations.Param;
import hoop.ballshow.community.domain.BballFollow;

public interface BballFollowMapper
{
    /** 查询关注关系是否存在 */
    public BballFollow selectFollow(@Param("followerId") Long followerId, @Param("followeeId") Long followeeId);
    /** 我的关注列表 */
    public List<BballFollow> selectFollowingList(Long followerId);
    /** 我的粉丝列表 */
    public List<BballFollow> selectFollowerList(Long followeeId);
    /** 关注数 */
    public int selectFollowingCount(Long followerId);
    /** 粉丝数 */
    public int selectFollowerCount(Long followeeId);
    public int insertBballFollow(BballFollow bballFollow);
    public int deleteBballFollow(@Param("followerId") Long followerId, @Param("followeeId") Long followeeId);
}