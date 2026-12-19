package hoop.ballshow.basketball.player.mapper;

import java.util.List;
import hoop.ballshow.basketball.player.domain.BballUserProfile;

/**
 * 用户画像Mapper接口
 *
 * @author yuki
 * @date 2026-03-03
 */
public interface BballUserProfileMapper
{
    public BballUserProfile selectBballUserProfileByProfileId(Long profileId);

    public BballUserProfile selectBballUserProfileByUserId(Long userId);

    public List<BballUserProfile> selectBballUserProfileList(BballUserProfile bballUserProfile);

    public int insertBballUserProfile(BballUserProfile bballUserProfile);

    public int updateBballUserProfile(BballUserProfile bballUserProfile);

    /**
     * 增加检索次数并更新最近检索时间
     */
    public int incrementTotalSearches(Long userId);

    public int deleteBballUserProfileByProfileId(Long profileId);

    public int deleteBballUserProfileByProfileIds(Long[] profileIds);
}
